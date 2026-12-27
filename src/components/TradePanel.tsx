"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  erc20Abi,
  formatUnits,
  getAddress,
  parseUnits,
  type Address,
} from "viem";
import {
  AmmoraSwapClient,
  AmmoraV4LaunchCurveClient,
  parseAmmoraV4SwapReceipt,
  planERC20Approvals,
  giwaSepoliaAutoRouteDeployment,
} from "@ammora-protocol/sdk";
import {
  CHAIN_ID,
  FEE_POLICY,
  LAUNCH_FACTORY,
  WETH,
  getPublicClient,
  giwaSepolia,
} from "@/lib/giwa";
import { makeWalletClient, switchOrAddChain } from "@/lib/wallet";
import { explorerAddress, explorerTx, type LaunchToken } from "@/lib/launches";
import { useSettings } from "@/lib/i18n";

type BuyPreview = Awaited<ReturnType<AmmoraSwapClient["prepareExactIn"]>>;

type CurveQuote = {
  amountIn: bigint;
  amountOut: bigint;
  amountLeft: bigint;
  nextSqrtPrice: bigint;
  fee: bigint;
  asOfBlock: bigint;
};

type Preview =
  | { kind: "buy"; prepared: BuyPreview; outDecimals: number }
  | { kind: "sell"; quote: CurveQuote; tokenDecimals: number };

type Result = {
  hash: `0x${string}`;
  received: bigint;
  outDecimals: number;
  label: string;
};

const short = (value: string) =>
  value.length > 14 ? `${value.slice(0, 8)}...${value.slice(-6)}` : value;

function fmt(raw: bigint, decimals: number, maxFraction = 6): string {
  if (typeof raw !== "bigint" || raw < 0n) return "—";
  const value = formatUnits(raw, decimals);
  const [integer, fraction = ""] = value.split(".");
  const trimmed = fraction.slice(0, maxFraction).replace(/0+$/, "");
  return trimmed ? `${integer}.${trimmed}` : integer;
}

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const SwapIcon = () => (
  <Icon>
    <path d="M7 17V7m0 0L3.5 10.5M7 7l3.5 3.5" />
    <path d="M17 7v10m0 0 3.5-3.5M17 17l-3.5-3.5" />
  </Icon>
);

const CheckIcon = () => (
  <Icon>
    <path d="m5 12 4.5 4.5L19 7" />
  </Icon>
);

const CopyIcon = () => (
  <Icon>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </Icon>
);

const ExternalIcon = () => (
  <Icon>
    <path d="M14 4h6v6" />
    <path d="M20 4l-9 9" />
    <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </Icon>
);

export default function TradePanel({
  curve,
  token,
  account,
  refreshNonce,
  onSuccess,
  initialMode = "buy",
}: {
  curve: string;
  token: LaunchToken | null;
  account: string | null;
  refreshNonce: number;
  onSuccess: (hash: string, token: LaunchToken | null) => void;
  initialMode?: "buy" | "sell";
}) {
  const { t } = useSettings();
  const [mode, setMode] = useState<"buy" | "sell">(initialMode);
  const [amount, setAmount] = useState("0.001");
  const [slippage, setSlippage] = useState("50");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [balances, setBalances] = useState<{ weth: bigint; token: bigint } | null>(null);
  const [balancesUpdated, setBalancesUpdated] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const curveAddress = curve && /^0x[0-9a-fA-F]{40}$/.test(curve) ? getAddress(curve) : null;
  const tokenAddress = token?.token ?? null;
  const tokenDecimals = token?.decimals ?? 18;
  const graduated = Boolean(token?.graduated);
  const canTrade = Boolean(account && curveAddress && tokenAddress && !graduated);

  const loadBalances = useCallback(async () => {
    if (!account) {
      setBalances(null);
      return;
    }
    try {
      const publicClient = getPublicClient();
      const [weth, tokenBalance] = await Promise.all([
        publicClient.readContract({ address: WETH, abi: erc20Abi, functionName: "balanceOf", args: [account as Address] }),
        tokenAddress
          ? publicClient.readContract({ address: tokenAddress, abi: erc20Abi, functionName: "balanceOf", args: [account as Address] })
          : Promise.resolve(0n),
      ]);
      setBalances({ weth, token: tokenBalance });
      setBalancesUpdated(Date.now());
    } catch {
      // Keep the previous balances; a failed balance read must not block quoting.
    }
  }, [account, tokenAddress]);

  useEffect(() => {
    // Reset transient trade state when the market or mode changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreview(null);
    setResult(null);
    setError("");
    setCopied(false);
    setAmount(mode === "buy" ? "0.001" : "1");
    void loadBalances();
  }, [curve, token?.token, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Refresh balances when the parent requests a reload.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadBalances();
  }, [refreshNonce, loadBalances]);

  useEffect(() => {
    if (!account) return;
    const interval = setInterval(() => void loadBalances(), 30_000);
    return () => clearInterval(interval);
  }, [account, loadBalances]);

  const symbol = token?.symbol ?? "TOKEN";
  const amountLabel = mode === "buy" ? t("trade.amountBuy") : t("trade.amountSell", { symbol });
  const inputDecimals = mode === "buy" ? 18 : tokenDecimals;
  const outputDecimals = mode === "buy" ? tokenDecimals : 18;
  const outputSymbol = mode === "buy" ? symbol : "WETH";

  const quotedOut = preview
    ? preview.kind === "buy"
      ? preview.prepared.quote.expectedAmountOut
      : preview.quote.amountOut
    : 0n;
  const quotedFee = preview
    ? preview.kind === "buy"
      ? preview.prepared.quote.feeAmount ?? 0n
      : preview.quote.fee
    : 0n;
  const feeDecimals = preview
    ? preview.kind === "buy"
      ? preview.prepared.quote.feeToken === WETH
        ? 18
        : tokenDecimals
      : tokenDecimals
    : 18;
  const minimumOut = preview
    ? preview.kind === "buy"
      ? preview.prepared.quote.minimumAmountOut
      : (quotedOut * BigInt(10_000 - Number(slippage))) / 10_000n
    : 0n;

  const rate = useMemo(() => {
    if (!preview) return "";
    if (mode === "buy") {
      const one = parseUnits("1", outputDecimals);
      const out = quotedOut / one;
      return t("trade.rateBuy", { out: fmt(out, outputDecimals, 8), symbol });
    }
    const one = parseUnits("1", tokenDecimals);
    const out = quotedOut / one;
    return t("trade.rateSell", { out: fmt(out, 18, 8), symbol });
  }, [preview, mode, quotedOut, outputDecimals, tokenDecimals, symbol, t]);

  const onCopy = async () => {
    if (!tokenAddress) return;
    try {
      await navigator.clipboard.writeText(tokenAddress);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const guardChain = async () => {
    try {
      await switchOrAddChain();
      return true;
    } catch {
      setError(t("network.switchFail"));
      return false;
    }
  };

  const handlePreview = async () => {
    setError("");
    setResult(null);
    setPreview(null);
    if (!account) {
      setError(t("error.connectWallet"));
      return;
    }
    if (!curveAddress || !tokenAddress) {
      setError(t("trade.noCurve"));
      return;
    }
    if (graduated) {
      setError(t("trade.sellDisabled"));
      return;
    }
    if (Number(amount) <= 0) {
      setError(t("trade.invalidAmount"));
      return;
    }
    if (Number(slippage) <= 0) {
      setError(t("trade.slippageError"));
      return;
    }
    if (!(await guardChain())) return;

    setBusy(t("trade.previewLabel"));
    try {
      const publicClient = getPublicClient();
      const walletAddress = getAddress(account) as Address;

      if (mode === "buy") {
        const swaps = await AmmoraSwapClient.create(publicClient, {
          deploymentCatalog: { [CHAIN_ID]: giwaSepoliaAutoRouteDeployment },
        });
        const prepared = await swaps.prepareExactIn({
          model: "dbc",
          pool: curveAddress,
          tokenIn: WETH,
          inputAsset: "erc20",
          amountIn: parseUnits(amount, 18),
          payer: walletAddress,
          recipient: walletAddress,
          slippageBps: Number(slippage),
          executionMode: "direct-wallet",
        });
        const outDecimals = await publicClient.readContract({
          address: prepared.quote.tokenOut,
          abi: erc20Abi,
          functionName: "decimals",
        });
        setPreview({ kind: "buy", prepared, outDecimals });
      } else {
        const curveClient = new AmmoraV4LaunchCurveClient(publicClient, curveAddress, {
          launchFactory: LAUNCH_FACTORY,
          feePolicy: FEE_POLICY,
        });
        const quote = (await curveClient.quoteExactInput(parseUnits(amount, tokenDecimals), true)) as CurveQuote;
        setPreview({ kind: "sell", quote, tokenDecimals });
      }
      setNotice("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(null);
    }
  };

  const handleExecute = async () => {
    if (!preview || !account || !curveAddress || !tokenAddress) return;
    setError("");
    setResult(null);
    setBusy(t("trade.executing"));
    try {
      if (!(await guardChain())) return;
      const walletAddress = getAddress(account) as Address;
      const publicClient = getPublicClient();
      const wallet = makeWalletClient(walletAddress);

      if (preview.kind === "buy") {
        const execution = await preview.prepared.execute(wallet, {
          sendApprovals: true,
          exactApproval: true,
          onStatus: () => setBusy(t("trade.executing")),
        });
        const received = execution.amountReceived ?? execution.quote.expectedAmountOut;
        setResult({
          hash: execution.hash,
          received,
          outDecimals: preview.outDecimals,
          label: symbol,
        });
        onSuccess(execution.hash, token);
      } else {
        const curveClient = new AmmoraV4LaunchCurveClient(publicClient, curveAddress, {
          launchFactory: LAUNCH_FACTORY,
          feePolicy: FEE_POLICY,
        });
        const plan = await curveClient.planSwapExactInput({
          includedAmountIn: parseUnits(amount, tokenDecimals),
          baseForQuote: true,
          allowPartialFill: false,
          slippageBps: Number(slippage),
          recipient: walletAddress,
          // Deadline is evaluated at execution time, not during render.
          // eslint-disable-next-line react-hooks/purity
          deadline: BigInt(Math.floor(Date.now() / 1000) + 600),
        });

        const approvals = await planERC20Approvals(publicClient, walletAddress, plan.approvalRequirements);
        for (const approval of approvals) {
          for (const tx of approval.transactions) {
            const hash = await wallet.sendTransaction({
              ...tx,
              account: walletAddress,
              chain: giwaSepolia,
            });
            const receipt = await publicClient.waitForTransactionReceipt({ hash });
            if (receipt.status !== "success") throw new Error(t("trade.executeError"));
          }
        }

        const hash = await wallet.sendTransaction({
          ...plan.transaction,
          account: walletAddress,
          chain: giwaSepolia,
        });
        const receipt = await publicClient.waitForTransactionReceipt({ hash });
        if (receipt.status !== "success") throw new Error(t("trade.executeError"));
        const swap = parseAmmoraV4SwapReceipt(receipt, curveAddress);
        setResult({
          hash,
          received: swap.amountOut,
          outDecimals: 18,
          label: "WETH",
        });
        onSuccess(hash, token);
      }
      setNotice(t("trade.success"));
      void loadBalances();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="glass-strong p-5 sm:p-6" aria-labelledby="trade-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="trade-title" className="text-xl font-black text-foreground">
            {t("trade.title")}
          </h2>
          <p className="mt-1 text-sm leading-6 text-foreground-muted">{t("trade.subtitle")}</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-[11px] text-foreground-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          GIWA Sepolia · 91342
        </span>
      </div>

      {!token || !curveAddress ? (
        <div className="mt-4 rounded-2xl border border-line bg-subtle p-5 text-center">
          <p className="text-sm font-bold text-foreground">{t("trade.noToken")}</p>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-foreground-muted">
            {t("trade.pickTokenHint")}
          </p>
        </div>
      ) : graduated ? (
        <div className="mt-4 rounded-2xl border border-cyan-400/30 bg-cyan-400/5 p-5">
          <p className="text-sm font-bold text-cyan-200">{t("trade.sellDisabled")}</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas/40 px-3 py-2">
            <span className="text-[11px] text-foreground-dim">{t("tokens.swapPool")}</span>
            <a
              href={explorerAddress(token.canonicalPool)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-accent-foreground hover:underline"
            >
              {short(token.canonicalPool)}
              <ExternalIcon />
            </a>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-subtle p-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-400/30 to-cyan-400/20 font-mono text-xs font-black text-accent-foreground">
                {symbol.slice(0, 4)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-black text-foreground">{token.name}</p>
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-foreground-muted">
                  <button type="button" onClick={onCopy} className="inline-flex items-center gap-1 hover:text-accent-foreground">
                    {short(token.token)}
                    {copied ? <CheckIcon /> : <CopyIcon />}
                  </button>
                  <span className="text-foreground-dim">·</span>
                  <span>{short(curveAddress ?? "")}</span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wide text-foreground-dim">{t("trade.balances")}</p>
              <p className="mt-1 font-mono text-[11px] text-foreground">
                {balances ? `${fmt(balances.weth, 18)} WETH · ${fmt(balances.token, tokenDecimals)} ${symbol}` : "—"}
              </p>
              <p className="text-[10px] text-foreground-dim">
                {balancesUpdated ? `${t("trade.lastUpdated")}: ${new Date(balancesUpdated).toLocaleTimeString()}` : ""}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto]">
            <div>
              <label className="block text-sm font-semibold text-foreground">
                {amountLabel}
                <input
                  className="mt-2 w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  inputMode="decimal"
                  disabled={!canTrade}
                />
              </label>
            </div>
            <div>
              <label className="block text-sm font-semibold text-foreground">
                {t("trade.slippage")}
                <input
                  className="mt-2 w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                  value={slippage}
                  onChange={(event) => setSlippage(event.target.value)}
                  inputMode="numeric"
                  disabled={!canTrade}
                />
              </label>
            </div>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <div className="flex rounded-full border border-line p-1">
              {(["buy", "sell"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMode(option)}
                  className={`flex-1 rounded-full px-4 py-2 text-xs font-bold transition ${
                    mode === option ? "bg-accent text-ink" : "text-foreground-muted hover:text-accent-foreground"
                  }`}
                  aria-pressed={mode === option}
                >
                  {option === "buy" ? t("trade.buy") : t("trade.sell")}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handlePreview}
              disabled={!canTrade || Boolean(busy)}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-accent/40 px-5 py-3 text-sm font-bold text-accent-foreground transition hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <SwapIcon />
              {busy ? t("trade.executing") : t("trade.preview")}
            </button>
          </div>

          {preview && (
            <div className="mt-4 rounded-2xl border border-accent/25 bg-accent/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-black text-foreground">{t("trade.previewLabel")}</p>
                <span className="rounded-full bg-accent/15 px-2 py-1 text-[10px] font-bold uppercase text-accent-foreground">
                  {mode === "buy" ? t("trade.buy") : t("trade.sell")}
                </span>
              </div>
              <div className="mt-3 grid gap-2 text-sm text-foreground-muted sm:grid-cols-2">
                <p>
                  {t("trade.estIn")}:{" "}
                  <span className="font-mono font-semibold text-foreground">
                    {fmt(
                      mode === "buy"
                        ? parseUnits(amount, 18)
                        : parseUnits(amount, tokenDecimals),
                      inputDecimals,
                    )}{" "}
                    {mode === "buy" ? "WETH" : symbol}
                  </span>
                </p>
                <p>
                  {t("trade.estOut")}:{" "}
                  <span className="font-mono font-semibold text-foreground">
                    {fmt(quotedOut, outputDecimals)} {outputSymbol}
                  </span>
                </p>
                <p>
                  {t("trade.minimumOut")}:{" "}
                  <span className="font-mono font-semibold text-foreground">
                    {fmt(minimumOut, outputDecimals)} {outputSymbol}
                  </span>
                </p>
                <p>
                  {t("trade.fee")}:{" "}
                  <span className="font-mono font-semibold text-foreground">
                    {fmt(quotedFee, feeDecimals)}{" "}
                    {mode === "buy" && preview.kind === "buy" && preview.prepared.quote.feeToken && preview.prepared.quote.feeToken !== WETH
                      ? symbol
                      : mode === "buy"
                        ? "WETH"
                        : symbol}
                  </span>
                </p>
              </div>
              <p className="mt-2 text-xs text-foreground-muted">{rate}</p>
              <p className="mt-1 text-[11px] leading-5 text-foreground-dim">{t("trade.previewFirst")}</p>
              <button
                type="button"
                onClick={handleExecute}
                disabled={Boolean(busy)}
                className="mt-3 w-full rounded-full bg-accent px-6 py-3 text-sm font-black text-ink transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? t("trade.executing") : t("trade.confirm")}
              </button>
            </div>
          )}

          {result && (
            <div className="mt-4 rounded-2xl border border-accent/30 bg-accent/10 p-4 text-sm text-accent-foreground">
              <p className="font-bold">{t("trade.success")}</p>
              <p className="mt-1">
                {t("trade.received")}: {fmt(result.received, result.outDecimals)} {result.label}
              </p>
              <a
                href={explorerTx(result.hash)}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-semibold underline"
              >
                {t("trade.txLink")}
                <ExternalIcon />
              </a>
            </div>
          )}

          {notice && (
            <p role="status" className="mt-3 text-xs text-accent-foreground">
              {notice}
            </p>
          )}
        </>
      )}

      {error && (
        <div role="alert" className="mt-4 rounded-2xl border border-down/30 bg-down/10 p-3 text-sm text-down">
          {error}
        </div>
      )}
      </section>
    );
}