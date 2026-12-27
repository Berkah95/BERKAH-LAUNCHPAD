"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { formatUnits } from "viem";
import {
  explorerAddress,
  fetchRecentLaunchLogs,
  enrichLaunchTokens,
  mergeLaunchTokens,
  statusLabelKey,
  tokenStage,
  toLaunchLogEntry,
  type LaunchToken,
  type TokenStage,
} from "@/lib/launches";
import { getPublicClient } from "@/lib/giwa";
import { useSettings } from "@/lib/i18n";
import { connectWallet, switchOrAddChain } from "@/lib/wallet";
import TradePanel from "./TradePanel";

const INITIAL_LIMIT = 60;
const POLL_MS = 60_000;

const short = (value: string) =>
  value.length > 14 ? `${value.slice(0, 8)}...${value.slice(-6)}` : value;

const shortPool = (value: string) =>
  value === "0x0000000000000000000000000000000000000000"
    ? "—"
    : value.length > 14
      ? `${value.slice(0, 8)}...${value.slice(-6)}`
      : value;

function formatEth(raw: bigint) {
  const value = Number(formatUnits(raw, 18));
  if (!Number.isFinite(value)) return "—";
  if (value === 0) return "0 ETH";
  if (Math.abs(value) < 1_000) {
    return `${value.toFixed(6).replace(/0+$/, "").replace(/\.$/, "")} ETH`;
  }
  return `${new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(value)} ETH`;
}

function Icon({ children, className = "h-4 w-4" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const CopyIcon = () => (
  <Icon>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </Icon>
);

const CheckIcon = () => (
  <Icon>
    <path d="m5 12 4.5 4.5L19 7" />
  </Icon>
);

const RefreshIcon = () => (
  <Icon>
    <path d="M20 11a8 8 0 1 0-2.3 6.4" />
    <path d="M20 4v7h-7" />
  </Icon>
);

const ExternalIcon = () => (
  <Icon>
    <path d="M14 4h6v6" />
    <path d="M20 4l-9 9" />
    <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </Icon>
);

const TradeIcon = () => (
  <Icon>
    <path d="M7 17V7m0 0L3.5 10.5M7 7l3.5 3.5" />
    <path d="M17 7v10m0 0 3.5-3.5M17 17l-3.5-3.5" />
  </Icon>
);

const ArrowIcon = () => (
  <Icon>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
);

function CopyAddress({
  address,
  copied,
  onCopy,
  label,
  className = "",
}: {
  address: string;
  copied: boolean;
  onCopy: (address: string) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onCopy(address)}
      className={`group inline-flex min-w-0 items-center gap-1.5 font-mono text-[11px] text-foreground-muted transition hover:text-accent-foreground ${className}`}
      title={label}
      aria-label={label}
    >
      <span className="truncate">{short(address)}</span>
      {copied ? (
        <span className="text-accent-foreground">
          <CheckIcon />
        </span>
      ) : (
        <span className="text-foreground-dim transition group-hover:text-accent-foreground">
          <CopyIcon />
        </span>
      )}
    </button>
  );
}

function ProgressBar({
  bps,
  label,
  valueLabel,
  highlight = false,
}: {
  bps: number;
  label: string;
  valueLabel: string;
  highlight?: boolean;
}) {
  const percent = Math.max(0, Math.min(100, bps / 100));
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[11px]">
        <span className={highlight ? "font-semibold text-warning" : "text-foreground-dim"}>{label}</span>
        <span className="font-mono font-semibold text-foreground">{valueLabel}</span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        aria-label={label}
        className={`h-2 overflow-hidden rounded-full bg-track ${highlight ? "ring-1 ring-warning/40" : ""}`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${
            highlight
              ? "bg-gradient-to-r from-amber-300 via-warning to-cyan-400 shadow-[0_0_14px_rgba(252,211,77,0.65)]"
              : "bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400"
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl border border-line bg-panel ${className}`} />;
}

type TokenMode = TokenStage;

export default function TokenMarket({
  refreshNonce,
  onTrade,
  pageSize = 6,
  allHref = "/launchpad/onchain",
  focusToken = null,
  initialMode = "buy",
}: {
  refreshNonce?: number;
  onTrade?: (token: LaunchToken) => void;
  pageSize?: number;
  allHref?: string;
  focusToken?: string | null;
  initialMode?: "buy" | "sell";
}) {
  const { t } = useSettings();
  const [mode, setMode] = useState<TokenMode>("new");
  const [tokens, setTokens] = useState<LaunchToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [copied, setCopied] = useState("");
  const [account, setAccount] = useState<string | null>(null);
  const [selected, setSelected] = useState<LaunchToken | null>(null);
  const [tradeNonce, setTradeNonce] = useState(0);
  const requestId = useRef(0);
  const lastBlock = useRef<bigint | null>(null);
  const pollInFlight = useRef(false);
  const handledFocus = useRef<string | null>(null);
  const MAX_UNKNOWN_RETRY = 2;
  const attempts = useRef<Map<string, number>>(new Map());

  const retryUnknown = useCallback(async (current: LaunchToken[]) => {
    const pending = current.filter(
      (token) =>
        (token.name === "Unknown token" ||
          token.symbol === "???" ||
          (token.status > 0 && token.totalSupply === 0n)) &&
        (attempts.current.get(token.token.toLowerCase()) ?? 0) < MAX_UNKNOWN_RETRY,
    );
    if (pending.length === 0) return;
    pending.forEach((token) =>
      attempts.current.set(token.token.toLowerCase(), (attempts.current.get(token.token.toLowerCase()) ?? 0) + 1),
    );
    await new Promise((resolve) => setTimeout(resolve, 1200));
    try {
      const incoming = await enrichLaunchTokens(pending.map(toLaunchLogEntry));
      setTokens((value) => mergeLaunchTokens(value, incoming));
    } catch {
      // Keep the transparent "Unknown token" card when the retry still fails.
    }
  }, []);

  useEffect(() => {
    void retryUnknown(tokens);
  }, [tokens, retryUnknown]);

  useEffect(() => {
    void (async () => {
      const provider = (window as Window & {
        ethereum?: { request: (args: { method: string }) => Promise<unknown> };
      }).ethereum;
      if (!provider) return;
      try {
        const accounts = (await provider.request({ method: "eth_accounts" })) as string[];
        if (Array.isArray(accounts) && accounts[0]) setAccount(accounts[0]);
      } catch {
        // Wallet locked or not installed; the connect prompt remains.
      }
    })();
  }, []);

  const onConnect = useCallback(async () => {
    try {
      const wallet = await connectWallet();
      setAccount(wallet.account);
    } catch {
      try {
        await switchOrAddChain();
        const wallet = await connectWallet();
        setAccount(wallet.account);
      } catch {
        // Keep the connect prompt; the wallet can be retried.
      }
    }
  }, []);

  const applyTokens = useCallback((incoming: LaunchToken[], options: { replace?: boolean } = {}) => {
    setTokens((current) => (options.replace ? incoming : mergeLaunchTokens(current, incoming)));
    const newest = incoming.reduce<bigint | null>(
      (max, token) => (max === null || token.blockNumber > max ? token.blockNumber : max),
      null,
    );
    if (newest !== null) lastBlock.current = newest;
  }, []);

  const load = useCallback(
    async ({ full }: { full: boolean }) => {
      const id = ++requestId.current;
      if (full) setLoading(true);
      else setRefreshing(true);
      setError("");
      try {
        const fromBlock = full || lastBlock.current === null ? 0n : lastBlock.current + 1n;
        const logs = await fetchRecentLaunchLogs(full ? INITIAL_LIMIT : 50, getPublicClient(), fromBlock);
        const enriched = await enrichLaunchTokens(logs);
        if (id !== requestId.current) return;
        applyTokens(enriched, { replace: full });
        setLastUpdated(Date.now());
      } catch (cause) {
        if (id !== requestId.current) return;
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [applyTokens],
  );

  useEffect(() => {
    // Initial/refresh fetch; load resets loading in its finally block.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load({ full: true });
    // refreshNonce is the manual/transaction-triggered reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshNonce]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (pollInFlight.current) return;
      if (document.visibilityState === "hidden") return;
      pollInFlight.current = true;
      void load({ full: false }).finally(() => {
        pollInFlight.current = false;
      });
    }, POLL_MS);
    return () => clearInterval(interval);
  }, [load]);

  const onTradeSuccess = useCallback(
    (hash: string, token: LaunchToken | null) => {
      setTradeNonce((value) => value + 1);
      if (token) setSelected(token);
      void load({ full: true });
    },
    [load],
  );

  const onCopy = useCallback(async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(address);
      window.setTimeout(() => setCopied((current) => (current === address ? "" : current)), 2000);
    } catch {
      setCopied("");
    }
  }, []);

  const groups = useMemo(() => {
    const newTokens = tokens.filter((token) => tokenStage(token) === "new");
    const almostTokens = tokens
      .filter((token) => tokenStage(token) === "almost")
      .sort((a, b) => b.progressBps - a.progressBps || Number(b.blockNumber - a.blockNumber));
    const graduatedTokens = tokens.filter((token) => tokenStage(token) === "graduated");
    return { newTokens, almostTokens, graduatedTokens };
  }, [tokens]);

  const lists: Record<TokenMode, LaunchToken[]> = useMemo(
    () => ({
      new: groups.newTokens,
      almost: groups.almostTokens,
      graduated: groups.graduatedTokens,
    }),
    [groups],
  );

  const visibleAll = lists[mode];
  const focused =
    focusToken && visibleAll.some((token) => token.token.toLowerCase() === focusToken.toLowerCase())
      ? visibleAll.find((token) => token.token.toLowerCase() === focusToken.toLowerCase())!
      : null;
  const visible = focused
    ? [focused, ...visibleAll.filter((token) => token.token !== focused.token)].slice(0, pageSize)
    : visibleAll.slice(0, pageSize);

  useEffect(() => {
    if (selected && tokens.some((token) => token.token === selected.token)) return;
    const next = visibleAll.find((token) => token.status === 1) ?? visibleAll[0] ?? null;
    // Default selection once the first batch of tokens arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelected(next);
  }, [tokens, selected, visibleAll]);

  useEffect(() => {
    if (!focusToken || handledFocus.current === focusToken) return;
    const target = tokens.find((token) => token.token.toLowerCase() === focusToken.toLowerCase());
    if (!target) return;
    handledFocus.current = focusToken;
    // Deep link: switch to the token's stage and open its trade panel.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(tokenStage(target));
    setSelected(target);
    setTradeNonce((value) => value + 1);
    window.setTimeout(() => {
      document.getElementById("trade-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
  }, [focusToken, tokens]);

  const tabHint = (tab: TokenMode) => {
    if (tab === "new") return t("tokens.tab.newHint");
    if (tab === "almost") return t("tokens.tab.almostHint");
    return t("tokens.tab.graduatedHint");
  };

  if (loading && tokens.length === 0) {
    return (
      <section className="glass-strong p-5 sm:p-6" aria-busy="true" aria-live="polite">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-foreground">{t("tokens.section.title")}</h2>
            <p className="mt-1 text-sm text-foreground-muted">{t("tokens.section.subtitle")}</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs text-foreground-muted">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
            {t("tokens.loading")}
          </span>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-56" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="glass-strong p-5 sm:p-6" aria-labelledby="token-market-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="token-market-title" className="text-xl font-black text-foreground">
            {t("tokens.section.title")}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-foreground-muted">{t("tokens.section.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {lastUpdated && (
            <span className="text-[11px] text-foreground-dim">
              {t("tokens.lastUpdated")}: {new Date(lastUpdated).toLocaleTimeString()}
            </span>
          )}
          <button
            type="button"
            onClick={() => void load({ full: true })}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-bold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground disabled:opacity-50"
          >
            <RefreshIcon />
            {refreshing ? t("tokens.refreshing") : t("tokens.refresh")}
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3" role="tablist" aria-label={t("tokens.tabs.label")}>
        {(["new", "almost", "graduated"] as const).map((tab) => {
          const count = lists[tab].length;
          const active = mode === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              title={tabHint(tab)}
              onClick={() => setMode(tab)}
              className={`rounded-2xl border px-4 py-3 text-left transition ${
                active
                  ? "border-accent/60 bg-accent/15 shadow-[0_0_0_1px_rgba(52,211,153,0.15)]"
                  : "border-line bg-subtle hover:border-accent/40 hover:bg-panel"
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className={`text-xs font-black ${active ? "text-accent-foreground" : "text-foreground"}`}>
                  {tab === "new"
                    ? t("tokens.tab.new")
                    : tab === "almost"
                      ? t("tokens.tab.almost")
                      : t("tokens.tab.graduated")}
                </span>
                <span
                  className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 font-mono text-[10px] font-bold ${
                    active ? "bg-accent text-ink" : "bg-line text-foreground-muted"
                  }`}
                >
                  {count}
                </span>
              </span>
              <span className="mt-1 block text-[10px] leading-4 text-foreground-dim">{tabHint(tab)}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-subtle px-3 py-2 text-[11px] text-foreground-muted">
        <span className="inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
        <span>{t("tokens.source")}</span>
        <a
          href={explorerAddress("0x35353a2Dab7426EcCAe6f5FB267702a542ab68fA")}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-accent-foreground hover:underline"
        >
          {t("tokens.factory")}
          <ExternalIcon />
        </a>
        <span className="text-foreground-dim">{t("tokens.scanWindow")}</span>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-2xl border border-down/30 bg-down/10 p-4">
          <p className="text-sm font-bold text-down">{t("tokens.error.title")}</p>
          <p className="mt-1 text-sm text-down">{t("tokens.error.body")}</p>
          <p className="mt-2 break-all font-mono text-[11px] text-down/80">{error}</p>
          <button
            type="button"
            onClick={() => void load({ full: true })}
            className="mt-3 rounded-full border border-down/40 px-4 py-2 text-xs font-bold text-down transition hover:bg-down/10"
          >
            {t("tokens.retry")}
          </button>
        </div>
      )}

      {!error && visible.length === 0 && (
        <div className="mt-4 rounded-2xl border border-line bg-subtle p-6 text-center">
          <p className="text-sm font-bold text-foreground">
            {mode === "new"
              ? t("tokens.empty.newTitle")
              : mode === "almost"
                ? t("tokens.empty.almostTitle")
                : t("tokens.empty.graduatedTitle")}
          </p>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-foreground-muted">
            {mode === "new"
              ? t("tokens.empty.newBody")
              : mode === "almost"
                ? t("tokens.empty.almostBody")
                : t("tokens.empty.graduatedBody")}
          </p>
          {mode === "new" && (
            <Link
              href="/launchpad"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-black text-ink transition hover:brightness-105"
            >
              {t("portfolio.cta.create")}
              <ArrowIcon />
            </Link>
          )}
        </div>
      )}

      {!error && visible.length > 0 && (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visible.map((token) => {
              const key = token.token.toLowerCase();
              const copiedThis = copied === key;
              const statusKey = statusLabelKey(token.status);
              const almost = tokenStage(token) === "almost";
              return (
                <article
                  key={key}
                  className={`group rounded-2xl border p-4 transition ${
                    almost
                      ? "border-warning/40 bg-warning/[0.06] hover:border-warning/70 hover:bg-warning/[0.09]"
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
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {almost && (
                        <span className="rounded-full bg-warning/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-warning">
                          {t("tokens.almostBadge")}
                        </span>
                      )}
                      <span
                        className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${
                          token.graduated
                            ? "bg-cyan-400/15 text-cyan-300"
                            : token.ready
                              ? "bg-warning/15 text-warning"
                              : "bg-accent/15 text-accent-foreground"
                        }`}
                      >
                        {t(statusKey)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-line bg-canvas/40 px-2.5 py-2">
                    <span className="text-[10px] uppercase tracking-wide text-foreground-dim">
                      {t("tokens.contract")}
                    </span>
                    <CopyAddress
                      address={token.token}
                      copied={copiedThis}
                      onCopy={onCopy}
                      label={`${t("tokens.copy")} ${token.symbol}`}
                    />
                    {copiedThis && <span className="sr-only">{t("tokens.copied")}</span>}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <p className="text-foreground-dim">{t("tokens.price")}</p>
                      <p className="mt-0.5 font-mono font-semibold text-foreground">
                        {token.degraded ? "—" : `${formatEth(token.priceRaw18)}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-foreground-dim">{t("tokens.marketCap")}</p>
                      <p className="mt-0.5 font-mono font-semibold text-foreground">
                        {token.degraded ? "—" : `${formatEth(token.marketCapRaw18)}`}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3">
                    <ProgressBar
                      bps={token.progressBps}
                      label={t("tokens.progress")}
                      valueLabel={`${Math.round((token.progressBps / 100) * 10) / 10}%`}
                      highlight={almost}
                    />
                    {almost && (
                      <p className="mt-1 text-[10px] font-medium text-warning">{t("tokens.tab.almostHint")}</p>
                    )}
                  </div>

                  {token.graduated && (
                    <div className="mt-3 rounded-xl border border-cyan-400/25 bg-cyan-400/5 p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-wide text-cyan-200">
                          {t("tokens.swapPool")}
                        </span>
                        <CopyAddress
                          address={token.canonicalPool}
                          copied={copied === `${key}:pool`}
                          onCopy={onCopy}
                          label={`${t("tokens.copy")} pool`}
                        />
                      </div>
                      <p className="mt-1 truncate font-mono text-[10px] text-foreground-muted">
                        {shortPool(token.canonicalPool)}
                      </p>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {token.graduated ? (
                      <a
                        href={explorerAddress(token.canonicalPool)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-cyan-400/35 px-3 py-2 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-400/10"
                      >
                        <TradeIcon />
                        {t("tokens.viewPool")}
                        <ExternalIcon />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(token);
                          onTrade?.(token);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-3 py-2 text-[11px] font-black text-ink transition hover:brightness-105"
                      >
                        <TradeIcon />
                        {t("tokens.trade")}
                      </button>
                    )}
                    <a
                      href={explorerAddress(token.token)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1 rounded-full border border-line px-3 py-2 text-[11px] font-semibold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
                      aria-label={`${t("tokens.viewExplorer")} ${token.symbol}`}
                      title={t("tokens.viewExplorer")}
                    >
                      <ExternalIcon />
                    </a>
                  </div>

                  {token.graduated && (
                    <p className="mt-2 text-[10px] leading-4 text-foreground-dim">{t("tokens.graduatedNote")}</p>
                  )}
                  {token.ready && !token.graduated && (
                    <p className="mt-2 text-[10px] leading-4 text-warning">{t("tokens.readyNote")}</p>
                  )}
                </article>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-foreground-dim">
              {t("tokens.countInTab", { shown: visible.length, total: visibleAll.length })}
              {" · "}
              {t("tokens.footer", { count: visibleAll.length })}
            </p>
            {visibleAll.length > pageSize && (
              <Link
                href={allHref}
                className="inline-flex items-center gap-2 rounded-full border border-accent/40 px-4 py-2 text-[11px] font-bold text-accent-foreground transition hover:bg-accent/10"
              >
                {t("tokens.viewAllOnchain")}
                <ArrowIcon />
              </Link>
            )}
          </div>

          <div id="trade-panel" className="mt-6 scroll-mt-28 rounded-2xl border border-line bg-subtle p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-foreground">{t("trade.title")}</p>
                <p className="mt-1 text-xs text-foreground-muted">
                  {selected ? `${selected.symbol} · ${selected.name}` : t("trade.noToken")}
                </p>
              </div>
              {account ? (
                <button
                  type="button"
                  onClick={() => void switchOrAddChain().then(() => onConnect())}
                  className="rounded-full border border-line px-3 py-2 text-[11px] font-bold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
                >
                  {t("network.switch")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void onConnect()}
                  className="rounded-full bg-accent px-4 py-2 text-xs font-black text-ink"
                >
                  {t("common.connect")}
                </button>
              )}
            </div>
            {account && selected ? (
              selected.status === 1 ? (
                <div className="mt-3">
                  <TradePanel
                    key={`${selected.token}:${initialMode}`}
                    curve={selected.curve}
                    token={selected}
                    account={account}
                    refreshNonce={tradeNonce}
                    initialMode={initialMode}
                    onSuccess={onTradeSuccess}
                  />
                </div>
              ) : (
                <div className="mt-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm leading-6 text-warning">
                  {t("tokens.notTrading")}
                </div>
              )
            ) : (
              <p className="mt-3 text-xs leading-5 text-foreground-muted">{t("trade.selectToken")}</p>
            )}
          </div>
        </>
      )}
    </section>
  );
}