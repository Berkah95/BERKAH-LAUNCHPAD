"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatUnits } from "viem";
import ConsoleHeader from "@/components/ConsoleHeader";
import {
  explorerAddress,
  fetchLaunchLogsBefore,
  fetchRecentLaunchLogs,
  enrichLaunchTokens,
  mergeLaunchTokens,
  statusLabelKey,
  tokenStage,
  type LaunchLogEntry,
  type LaunchToken,
} from "@/lib/launches";
import { LAUNCH_FACTORY } from "@/lib/giwa";
import { useSettings } from "@/lib/i18n";
import { useWallet } from "@/lib/useWallet";

const PAGE_SIZE = 12;
const INITIAL_LOGS = 120;
const HYDRATE_BATCH = 12;
const MORE_LOGS = 96;

type Filter = "all" | "new" | "almost" | "graduated";

function mergeLogs(
  current: readonly LaunchLogEntry[],
  incoming: readonly LaunchLogEntry[],
): LaunchLogEntry[] {
  const map = new Map(current.map((entry) => [entry.token.toLowerCase(), entry]));
  for (const entry of incoming) map.set(entry.token.toLowerCase(), entry);
  return [...map.values()]
    .sort((a, b) => (a.blockNumber < b.blockNumber ? 1 : -1))
    .slice(0, 400);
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

function short(value: string) {
  return value.length > 14 ? `${value.slice(0, 8)}...${value.slice(-6)}` : value;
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

function MiniProgress({ bps, highlight, label }: { bps: number; highlight: boolean; label: string }) {
  const percent = Math.max(0, Math.min(100, bps / 100));
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3 text-[11px]">
        <span className={highlight ? "font-semibold text-warning" : "text-foreground-dim"}>{label}</span>
        <span className="font-mono font-semibold text-foreground">{`${Math.round(percent * 10) / 10}%`}</span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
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

function TokenCard({
  token,
  copied,
  onCopy,
}: {
  token: LaunchToken;
  copied: boolean;
  onCopy: (address: string) => void;
}) {
  const { t } = useSettings();
  const stage = tokenStage(token);
  const statusKey = statusLabelKey(token.status);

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
        <span className="text-[10px] uppercase tracking-wide text-foreground-dim">{t("tokens.contract")}</span>
        <CopyAddress
          address={token.token}
          copied={copied}
          onCopy={onCopy}
          label={`${t("tokens.copy")} ${token.symbol}`}
        />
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
        <MiniProgress bps={token.progressBps} highlight={stage === "almost"} label={t("tokens.progress")} />
      </div>

      <div className="mt-3 flex gap-2">
        <Link
          href={`/launchpad/tokens?token=${encodeURIComponent(token.token)}&mode=buy`}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-3 py-2 text-[11px] font-black text-ink transition hover:brightness-105"
        >
          {t("tokens.trade")}
        </Link>
        <a
          href={explorerAddress(token.token)}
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
        <p className="mt-2 text-[10px] leading-4 text-foreground-dim">{t("tokens.graduatedNote")}</p>
      )}
      {stage === "almost" && (
        <p className="mt-1 text-[10px] font-medium text-warning">{t("tokens.tab.almostHint")}</p>
      )}
    </article>
  );
}

export default function OnchainConsole() {
  const { t } = useSettings();
  const { account, connect, disconnect } = useWallet();
  const [logs, setLogs] = useState<LaunchLogEntry[]>([]);
  const [tokens, setTokens] = useState<LaunchToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [allLoaded, setAllLoaded] = useState(false);
  const [copied, setCopied] = useState("");
  const hydrating = useRef(false);
  const requestId = useRef(0);

  const loadInitial = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const initial = await fetchRecentLaunchLogs(INITIAL_LOGS);
      if (id !== requestId.current) return;
      setLogs(initial);
      setTokens([]);
      setAllLoaded(false);
      setVisibleCount(PAGE_SIZE);
    } catch (cause) {
      if (id === requestId.current) setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial fetch; loadInitial clears loading in its finally block.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadInitial();
  }, [loadInitial]);

  useEffect(() => {
    if (loading || hydrating.current) return;
    const missing = logs.filter(
      (entry) => !tokens.some((token) => token.token.toLowerCase() === entry.token.toLowerCase()),
    );
    if (missing.length === 0) return;

    hydrating.current = true;
    void (async () => {
      try {
        const enriched = await enrichLaunchTokens(missing.slice(0, HYDRATE_BATCH));
        setTokens((current) => mergeLaunchTokens(current, enriched));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        hydrating.current = false;
      }
    })();
  }, [logs, tokens, loading]);

  const loadMore = useCallback(async () => {
    if (loadingMore) return;
    const oldest = tokens[tokens.length - 1]?.blockNumber;
    if (!oldest) return;
    setLoadingMore(true);
    try {
      const more = await fetchLaunchLogsBefore(oldest, MORE_LOGS);
      const known = new Set(tokens.map((token) => token.token.toLowerCase()));
      const freshLogs = more.filter((entry) => !known.has(entry.token.toLowerCase()));
      setLogs((current) => mergeLogs(current, more));
      if (freshLogs.length === 0) {
        setAllLoaded(true);
      } else {
        const enriched = await enrichLaunchTokens(freshLogs);
        setTokens((current) => mergeLaunchTokens(current, enriched));
        setVisibleCount((current) => current + PAGE_SIZE);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, tokens]);

  const counts = useMemo(
    () => ({
      all: tokens.length,
      new: tokens.filter((token) => tokenStage(token) === "new").length,
      almost: tokens.filter((token) => tokenStage(token) === "almost").length,
      graduated: tokens.filter((token) => tokenStage(token) === "graduated").length,
    }),
    [tokens],
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return tokens.filter((token) => {
      if (filter !== "all" && tokenStage(token) !== filter) return false;
      if (!normalized) return true;
      return (
        token.name.toLowerCase().includes(normalized) ||
        token.symbol.toLowerCase().includes(normalized) ||
        token.token.toLowerCase().includes(normalized)
      );
    });
  }, [tokens, filter, query]);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;
  const hydratingMore = logs.length > tokens.length && !allLoaded;

  const onCopy = useCallback(async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(address);
      window.setTimeout(() => setCopied((current) => (current === address ? "" : current)), 2000);
    } catch {
      setCopied("");
    }
  }, []);

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: t("tokens.filter.all") },
    { key: "new", label: t("tokens.filter.new") },
    { key: "almost", label: t("tokens.filter.almost") },
    { key: "graduated", label: t("tokens.filter.graduated") },
  ];

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-canvas text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_5%,rgba(52,211,153,0.12),transparent_40%),radial-gradient(circle_at_85%_20%,rgba(34,211,238,0.08),transparent_42%)]" />
        <div className="grid-bg absolute inset-0 opacity-40" />
      </div>

      <ConsoleHeader account={account} onConnect={connect} onDisconnect={disconnect} />

      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              href="/launchpad/tokens"
              className="inline-flex items-center gap-2 text-xs font-bold text-foreground-muted transition hover:text-accent-foreground"
            >
              ← {t("tokens.section.title")}
            </Link>
            <h1 className="mt-2 text-2xl font-black text-foreground sm:text-3xl">
              {t("tokens.onchain.title")}
            </h1>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-foreground-muted">
              {t("tokens.onchain.subtitle")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadInitial()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-bold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4" aria-hidden="true">
              <path d="M20 11a8 8 0 1 0-2.3 6.4" />
              <path d="M20 4v7h-7" />
            </svg>
            {loading ? t("tokens.loading") : t("tokens.refresh")}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-subtle px-3 py-2 text-[11px] text-foreground-muted">
          <span className="inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
          <span>{t("tokens.source")}</span>
          <a
            href={`https://sepolia-explorer.giwa.io/address/${LAUNCH_FACTORY}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-accent-foreground hover:underline"
          >
            {t("tokens.factory")}
          </a>
          <span className="text-foreground-dim">{t("tokens.scanWindowAll")}</span>
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 gap-2">
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder={t("tokens.search")}
              className="w-full rounded-xl border border-line bg-subtle px-4 py-2.5 text-sm text-foreground outline-none transition placeholder:text-foreground-dim focus:border-accent focus:ring-2 focus:ring-accent/20 lg:max-w-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("tokens.tabs.label")}>
            {filters.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={filter === item.key}
                onClick={() => {
                  setFilter(item.key);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`rounded-full px-3 py-2 text-[11px] font-bold transition ${
                  filter === item.key
                    ? "bg-accent text-ink"
                    : "border border-line text-foreground-muted hover:border-accent/50 hover:text-accent-foreground"
                }`}
              >
                {item.label}
                <span className="ml-1.5 opacity-70">{counts[item.key]}</span>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-2xl border border-down/30 bg-down/10 p-4">
            <p className="text-sm font-bold text-down">{t("tokens.error.title")}</p>
            <p className="mt-1 text-sm text-down">{t("tokens.error.body")}</p>
            <p className="mt-2 break-all font-mono text-[11px] text-down/80">{error}</p>
            <button
              type="button"
              onClick={() => void loadInitial()}
              className="mt-3 rounded-full border border-down/40 px-4 py-2 text-xs font-bold text-down transition hover:bg-down/10"
            >
              {t("tokens.retry")}
            </button>
          </div>
        )}

        {!error && loading && tokens.length === 0 && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="h-56 animate-pulse rounded-2xl border border-line bg-panel" />
            ))}
          </div>
        )}

        {!error && tokens.length > 0 && filtered.length === 0 && (
          <div className="mt-4 rounded-2xl border border-line bg-subtle p-6 text-center">
            <p className="text-sm font-bold text-foreground">{t("tokens.empty.allTitle")}</p>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-foreground-muted">
              {t("tokens.empty.allBody")}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
              className="mt-4 rounded-full border border-line px-4 py-2 text-xs font-bold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
            >
              {t("tokens.reset")}
            </button>
          </div>
        )}

        {!error && tokens.length > 0 && visible.length > 0 && (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visible.map((token) => (
                <TokenCard
                  key={token.token.toLowerCase()}
                  token={token}
                  copied={copied === token.token.toLowerCase()}
                  onCopy={onCopy}
                />
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-foreground-dim">
                {t("tokens.countInTab", { shown: visible.length, total: filtered.length })}
                {" · "}
                {t("tokens.footer", { count: tokens.length })}
                {hydratingMore ? ` · ${t("tokens.loading")}` : ""}
              </p>
              {hasMore ? (
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-full border border-accent/40 px-4 py-2 text-[11px] font-bold text-accent-foreground transition hover:bg-accent/10 disabled:opacity-50"
                >
                  {loadingMore ? t("tokens.loadingMore") : t("tokens.loadMore")}
                </button>
              ) : (
                <span className="text-[11px] font-semibold text-accent-foreground">{t("tokens.allLoaded")}</span>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}