"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatUnits, getAddress, parseAbi, type Address } from "viem";
import ConsoleHeader from "@/components/ConsoleHeader";
import {
  fetchRecentLaunchLogs,
  enrichLaunchTokens,
  statusLabelKey,
  tokenStage,
  type LaunchToken,
} from "@/lib/launches";
import { CHAIN_ID, getPublicClient } from "@/lib/giwa";
import { useSettings } from "@/lib/i18n";
import { useWallet } from "@/lib/useWallet";

const FETCH_LIMIT = 80;

const balanceAbi = parseAbi(["function balanceOf(address) view returns (uint256)"]);

type PortfolioTab = "created" | "purchased";
type Position = LaunchToken & { balance: bigint };

function short(value: string) {
  return value.length > 14 ? `${value.slice(0, 8)}...${value.slice(-6)}` : value;
}

function formatEth(raw: bigint) {
  const value = Number(formatUnits(raw, 18));
  if (!Number.isFinite(value)) return "—";
  if (value === 0) return "0 ETH";
  if (Math.abs(value) < 1_000) {
    return `${value.toFixed(6).replace(/0+$/, "").replace(/\.$/, "")} ETH`;
  }
  return `${new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(value)} ETH`;
}

function unwrapMulticall<T>(entry: unknown): T | undefined {
  if (entry && typeof entry === "object" && "status" in entry && "result" in entry) {
    const item = entry as { status: string; result: T };
    return item.status === "success" ? item.result : undefined;
  }
  return entry as T | undefined;
}

function formatBalance(raw: bigint, decimals: number) {
  const value = formatUnits(raw, decimals);
  return value.includes(".") ? value.replace(/0+$/, "").replace(/\.$/, "") : value;
}

function CopyAddress({
  address,
  copied,
  onCopy,
  label,
}: {
  address: string;
  copied: boolean;
  onCopy: (address: string) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onCopy(address)}
      className="group inline-flex min-w-0 items-center gap-1.5 font-mono text-[11px] text-foreground-muted transition hover:text-accent-foreground"
      title={label}
      aria-label={label}
    >
      <span className="truncate">{short(address)}</span>
      <span className="text-foreground-dim transition group-hover:text-accent-foreground">
        {copied ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5" aria-hidden="true">
            <path d="M4 12.5l5 5L20 6.5" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-3.5 w-3.5" aria-hidden="true">
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15V6a2 2 0 0 1 2-2h9" />
          </svg>
        )}
      </span>
    </button>
  );
}

function PortfolioCard({
  token,
  balance,
  mode,
  copied,
  onCopy,
}: {
  token: LaunchToken;
  balance?: bigint;
  mode: PortfolioTab;
  copied: boolean;
  onCopy: (address: string) => void;
}) {
  const { t } = useSettings();
  const stage = tokenStage(token);
  const statusKey = statusLabelKey(token.status);
  const tradeHref = `/launchpad/tokens?token=${encodeURIComponent(token.token)}&mode=buy`;

  return (
    <article
      className={`rounded-2xl border p-4 transition ${
        stage === "almost"
          ? "border-warning/40 bg-warning/[0.06] hover:border-warning/70"
          : "border-line bg-subtle hover:border-accent/35 hover:bg-panel"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-400/30 to-cyan-400/20 font-mono text-[11px] font-black text-accent-foreground">
            {token.symbol.slice(0, 4)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-black text-foreground">{token.name}</p>
            <p className="font-mono text-[11px] text-foreground-dim">{token.symbol}</p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${
            token.graduated
              ? "bg-cyan-400/15 text-cyan-300"
              : stage === "almost"
                ? "bg-warning/15 text-warning"
                : "bg-accent/15 text-accent-foreground"
          }`}
        >
          {t(statusKey)}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-line bg-canvas/40 px-2.5 py-2">
        <span className="text-[10px] uppercase tracking-wide text-foreground-dim">{t("portfolio.contract")}</span>
        <CopyAddress
          address={token.token}
          copied={copied}
          onCopy={onCopy}
          label={`${t("portfolio.copy")} ${token.symbol}`}
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
        <div>
          <p className="text-foreground-dim">{t("portfolio.price")}</p>
          <p className="mt-0.5 font-mono font-semibold text-foreground">
            {token.degraded ? "—" : `${formatEth(token.priceRaw18)}`}
          </p>
        </div>
        <div>
          <p className="text-foreground-dim">{t("portfolio.marketCap")}</p>
          <p className="mt-0.5 font-mono font-semibold text-foreground">
            {token.degraded ? "—" : `${formatEth(token.marketCapRaw18)}`}
          </p>
        </div>
      </div>

      {balance !== undefined && (
        <div className="mt-3 rounded-xl border border-accent/25 bg-accent/10 p-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[10px] uppercase tracking-wide text-accent-foreground">
              {t("portfolio.balance")}
            </span>
            <span className="font-mono text-[11px] font-bold text-foreground">
              {formatBalance(balance, token.decimals)} {token.symbol}
            </span>
          </div>
          <p className="mt-0.5 text-[10px] text-foreground-dim">{t("portfolio.owned")}</p>
        </div>
      )}

      <div className="mt-3">
        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[11px]">
          <span className="text-foreground-dim">{t("portfolio.progress")}</span>
          <span className="font-mono font-semibold text-foreground">
            {`${Math.round((token.progressBps / 100) * 10) / 10}%`}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(token.progressBps / 100)}
          aria-label={t("portfolio.progress")}
          className={`h-2 overflow-hidden rounded-full bg-track ${
            stage === "almost" ? "ring-1 ring-warning/40" : ""
          }`}
        >
          <div
            className={`h-full rounded-full transition-[width] duration-500 ${
              stage === "almost"
                ? "bg-gradient-to-r from-amber-300 via-warning to-cyan-400 shadow-[0_0_14px_rgba(252,211,77,0.65)]"
                : "bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400"
            }`}
            style={{ width: `${Math.max(0, Math.min(100, token.progressBps / 100))}%` }}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {mode === "created" ? (
          <Link
            href={tradeHref}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-3 py-2 text-[11px] font-black text-ink transition hover:brightness-105"
          >
            {t("portfolio.trade")}
          </Link>
        ) : (
          <>
            <Link
              href={`/launchpad/tokens?token=${encodeURIComponent(token.token)}&mode=buy`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-3 py-2 text-[11px] font-black text-ink transition hover:brightness-105"
            >
              {t("portfolio.buy")}
            </Link>
            <Link
              href={`/launchpad/tokens?token=${encodeURIComponent(token.token)}&mode=sell`}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-line px-3 py-2 text-[11px] font-bold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
            >
              {t("portfolio.sell")}
            </Link>
          </>
        )}
        <a
          href={`https://sepolia-explorer.giwa.io/address/${token.token}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center rounded-full border border-line px-3 py-2 text-[11px] font-semibold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
          aria-label={`${t("tokens.viewExplorer")} ${token.symbol}`}
          title={t("tokens.viewExplorer")}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4" aria-hidden="true">
            <path d="M14 4h6v6" />
            <path d="M20 4l-9 9" />
            <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
          </svg>
        </a>
      </div>

      {token.graduated && (
        <p className="mt-2 text-[10px] leading-4 text-foreground-dim">{t("portfolio.graduatedNote")}</p>
      )}
      {token.ready && !token.graduated && (
        <p className="mt-1 text-[10px] leading-4 text-warning">{t("portfolio.readyNote")}</p>
      )}
      {stage === "almost" && (
        <p className="mt-1 text-[10px] font-medium text-warning">{t("tokens.tab.almostHint")}</p>
      )}
    </article>
  );
}

export default function PortfolioConsole() {
  const { t } = useSettings();
  const { account, chainId, connect, disconnect } = useWallet();
  const [tokens, setTokens] = useState<LaunchToken[]>([]);
  const [balances, setBalances] = useState<Map<string, bigint>>(() => new Map());
  const [tab, setTab] = useState<PortfolioTab>("created");
  const [manualTab, setManualTab] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const load = useCallback(async (wallet: string) => {
    setLoading(true);
    setError("");
    try {
      const client = getPublicClient();
      const logs = await fetchRecentLaunchLogs(FETCH_LIMIT, client);
      const enriched = await enrichLaunchTokens(logs);
      const results = (await client.multicall({
        contracts: enriched.map((token) => ({
          address: token.token,
          abi: balanceAbi,
          functionName: "balanceOf",
          args: [getAddress(wallet) as Address],
        })),
        allowFailure: true,
      })) as unknown[];

      const nextBalances = new Map<string, bigint>();
      enriched.forEach((token, index) => {
        const value = unwrapMulticall<bigint>(results[index]);
        if (typeof value === "bigint" && value > 0n) {
          nextBalances.set(token.token.toLowerCase(), value);
        }
      });

      setTokens(enriched);
      setBalances(nextBalances);
      setLastUpdated(Date.now());
      setLoaded(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!account) return;
    if (chainId !== null && chainId !== CHAIN_ID) return;
    // Load the wallet's tokens; load() clears loading in its finally block.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(account);
  }, [account, chainId, load]);

  useEffect(() => {
    if (!account || (chainId !== null && chainId !== CHAIN_ID)) return;
    const interval = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      void load(account);
    }, 60_000);
    return () => clearInterval(interval);
  }, [account, chainId, load]);

  const created = useMemo(() => {
    if (!account) return [];
    return tokens.filter((token) => token.creator.toLowerCase() === account.toLowerCase());
  }, [tokens, account]);

  const purchased = useMemo<Position[]>(() => {
    if (!account) return [];
    return tokens
      .filter((token) => balances.has(token.token.toLowerCase()))
      .map((token) => ({
        ...token,
        balance: balances.get(token.token.toLowerCase()) ?? 0n,
      }));
  }, [tokens, balances, account]);

  const activeTab: PortfolioTab =
    !manualTab && created.length === 0 && purchased.length > 0 ? "purchased" : tab;

  const visible = activeTab === "created" ? created : purchased;
  const wrongChain = account !== null && chainId !== null && chainId !== CHAIN_ID;

  const onCopy = useCallback(async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(address);
      window.setTimeout(() => setCopied((current) => (current === address ? "" : current)), 2000);
    } catch {
      setCopied("");
    }
  }, []);

  const selectTab = (next: PortfolioTab) => {
    setTab(next);
    setManualTab(true);
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-canvas text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_5%,rgba(52,211,153,0.12),transparent_40%),radial-gradient(circle_at_85%_20%,rgba(34,211,238,0.08),transparent_42%)]" />
        <div className="grid-bg absolute inset-0 opacity-40" />
      </div>

      <ConsoleHeader account={account} onConnect={connect} onDisconnect={disconnect} />

      <div className="mx-auto max-w-6xl px-6 py-8">
        {!account ? (
          <div className="glass-strong p-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent/15 text-accent-foreground">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-7 w-7" aria-hidden="true">
                <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                <path d="M3 10h18" />
                <circle cx="16.5" cy="14.5" r="1" />
              </svg>
            </div>
            <h2 className="mt-4 text-xl font-black text-foreground">{t("portfolio.connect.title")}</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-foreground-muted">
              {t("portfolio.connect.body")}
            </p>
            <button
              type="button"
              onClick={() => void connect()}
              className="mt-6 rounded-full bg-accent px-7 py-3 font-bold text-ink transition hover:brightness-105"
            >
              {t("portfolio.connect.button")}
            </button>
          </div>
        ) : wrongChain ? (
          <div role="alert" className="rounded-2xl border border-warning/30 bg-warning/10 p-6 text-sm text-warning">
            <p>{t("portfolio.wrongChain.body")}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-full border border-warning/40 px-5 py-2.5 font-bold text-foreground transition hover:bg-warning/10"
            >
              {t("portfolio.switch")}
            </button>
          </div>
        ) : loading && !loaded ? (
          <div className="glass-strong p-6" aria-busy="true" aria-live="polite">
            <h2 className="text-xl font-black text-foreground">{t("portfolio.loading")}</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-44 animate-pulse rounded-2xl border border-line bg-panel" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div role="alert" className="rounded-2xl border border-down/30 bg-down/10 p-6">
            <p className="text-sm font-bold text-down">{t("portfolio.error.title")}</p>
            <p className="mt-1 text-sm text-down">{t("portfolio.error.body")}</p>
            <p className="mt-2 break-all font-mono text-[11px] text-down/80">{error}</p>
            <button
              type="button"
              onClick={() => account && void load(account)}
              className="mt-4 rounded-full border border-down/40 px-5 py-2.5 text-xs font-bold text-down transition hover:bg-down/10"
            >
              {t("portfolio.retry")}
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-accent-foreground">
                  {t("portfolio.section.title")}
                </p>
                <h1 className="mt-2 text-2xl font-black text-foreground sm:text-3xl">
                  {t("portfolio.section.title")}
                </h1>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-foreground-muted">
                  {t("portfolio.section.subtitle")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-2 font-mono text-[11px] text-foreground-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  {short(account)}
                </span>
                <span className="rounded-full border border-accent/30 px-3 py-2 text-[11px] text-accent-foreground">
                  {t("portfolio.network")}
                </span>
                <button
                  type="button"
                  onClick={() => account && void load(account)}
                  disabled={loading}
                  className="rounded-full border border-line px-3 py-2 text-[11px] font-bold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground disabled:opacity-50"
                >
                  {loading ? t("portfolio.refreshing") : t("portfolio.refresh")}
                </button>
                <button
                  type="button"
                  onClick={disconnect}
                  className="rounded-full border border-line px-3 py-2 text-[11px] font-bold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
                >
                  {t("portfolio.disconnect")}
                </button>
              </div>
            </div>

            {lastUpdated && (
              <p className="mt-3 text-[11px] text-foreground-dim">
                {t("portfolio.lastUpdated")}: {new Date(lastUpdated).toLocaleTimeString()}
              </p>
            )}

            <div
              className="mt-5 grid gap-2 sm:grid-cols-2"
              role="tablist"
              aria-label={t("portfolio.tabs.label")}
            >
              {(
                [
                  { key: "created", label: t("portfolio.tab.created"), count: created.length },
                  { key: "purchased", label: t("portfolio.tab.purchased"), count: purchased.length },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === item.key}
                  onClick={() => selectTab(item.key)}
                  className={`rounded-2xl border px-4 py-3 text-left transition ${
                    activeTab === item.key
                      ? "border-accent/60 bg-accent/15"
                      : "border-line bg-subtle hover:border-accent/40 hover:bg-panel"
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-black ${activeTab === item.key ? "text-accent-foreground" : "text-foreground"}`}>
                      {item.label}
                    </span>
                    <span
                      className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 font-mono text-[10px] font-bold ${
                        activeTab === item.key ? "bg-accent text-ink" : "bg-line text-foreground-muted"
                      }`}
                    >
                      {item.count}
                    </span>
                  </span>
                  <span className="mt-1 block text-[10px] leading-4 text-foreground-dim">
                    {item.key === "created" ? t("portfolio.createdLabel") : t("portfolio.purchasedLabel")}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-4">
              {visible.length === 0 ? (
                <div className="rounded-2xl border border-line bg-subtle p-8 text-center">
                  <p className="text-sm font-bold text-foreground">
                    {activeTab === "created"
                      ? t("portfolio.empty.createdTitle")
                      : t("portfolio.empty.purchasedTitle")}
                  </p>
                  <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-foreground-muted">
                    {activeTab === "created"
                      ? t("portfolio.empty.createdBody")
                      : t("portfolio.empty.purchasedBody")}
                  </p>
                  <Link
                    href={activeTab === "created" ? "/launchpad" : "/launchpad/tokens"}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-black text-ink transition hover:brightness-105"
                  >
                    {activeTab === "created" ? t("portfolio.cta.create") : t("portfolio.cta.explore")}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {visible.map((token) => (
                    <PortfolioCard
                      key={token.token.toLowerCase()}
                      token={token}
                      balance={activeTab === "purchased" ? (token as Position).balance : undefined}
                      mode={activeTab}
                      copied={copied === token.token.toLowerCase()}
                      onCopy={onCopy}
                    />
                  ))}
                </div>
              )}
            </div>

            <p className="mt-4 text-center text-[11px] text-foreground-dim">
              {t("portfolio.footer", { count: visible.length, total: tokens.length })}
            </p>
          </>
        )}
      </div>
    </main>
  );
}