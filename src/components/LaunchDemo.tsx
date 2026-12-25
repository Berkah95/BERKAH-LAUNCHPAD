"use client";

import { useEffect, useState } from "react";
import { useSettings } from "@/lib/i18n";

type Range = "1H" | "24H" | "7D";
type Side = "buy" | "sell";

function makeSeries(range: Range, offset = 0) {
  const points = range === "1H" ? 28 : range === "24H" ? 48 : 72;
  const frequency = range === "1H" ? 5 : range === "24H" ? 9 : 14;
  return Array.from({ length: points }, (_, index) => {
    const wave = Math.sin(index / frequency) * 0.0035;
    const drift = (index / points) * 0.006;
    return Number((0.0385 + wave + drift + offset).toFixed(5));
  });
}

function NetworkTag({ withChainId = true }: { withChainId?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-accent-foreground">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
      </span>
      GIWA Sepolia{withChainId ? " · 91342" : ""}
    </span>
  );
}

export default function LaunchDemo() {
  const { t } = useSettings();
  const [range, setRange] = useState<Range>("24H");
  const [series, setSeries] = useState<number[]>(() => makeSeries("24H"));
  const [side, setSide] = useState<Side>("buy");
  const [amount, setAmount] = useState("0.05");
  const [trades, setTrades] = useState(0);
  const [toast, setToast] = useState<
    { key: "demo.toast.buy" | "demo.toast.sell" | "demo.error.amount"; amount?: string } | null
  >(null);

  function changeRange(next: Range) {
    setRange(next);
    setSeries(makeSeries(next));
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const price = series[series.length - 1];
  const firstPrice = series[0];
  const change = ((price / firstPrice - 1) * 100).toFixed(2);
  const numericAmount = Number(amount);
  const validAmount = Number.isFinite(numericAmount) && numericAmount > 0;

  const quote = !validAmount
    ? t("demo.error.amount")
    : side === "buy"
      ? `${numericAmount.toFixed(4)} WETH → ${(numericAmount / price).toFixed(2)} BRK`
      : `${numericAmount.toFixed(2)} BRK → ${(numericAmount * price).toFixed(5)} WETH`;

  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;
  const coords = series.map((value, index) => {
    const x = 10 + (index / (series.length - 1)) * 580;
    const y = 210 - ((value - min) / span) * 180;
    return { x, y };
  });
  const linePath = coords
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L590,210 L10,210 Z`;
  const last = coords[coords.length - 1];

  function executeDemo() {
    if (!validAmount) {
      setToast({ key: "demo.error.amount" });
      return;
    }
    const next = [...series];
    const current = next[next.length - 1];
    next[next.length - 1] = Number(
      (current * (side === "buy" ? 1.012 : 0.988)).toFixed(5),
    );
    setSeries(next);
    setTrades((count) => count + 1);
    setToast({
      key: side === "buy" ? "demo.toast.buy" : "demo.toast.sell",
      amount: `${amount} ${side === "buy" ? "WETH" : "BRK"}`,
    });
  }

  return (
    <div className="relative">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-[radial-gradient(circle_at_30%_20%,rgba(52,211,153,0.22),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(34,211,238,0.16),transparent_55%)] blur-2xl" />
      <div className="relative glass-strong overflow-hidden rounded-[2rem] shadow-[0_40px_100px_-40px_rgba(0,0,0,0.95)]">
        <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-emerald-400" />
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-emerald-300 to-cyan-400 text-lg font-black text-ink shadow-lg shadow-emerald-500/20">
                B
              </div>
              <div>
                <p className="text-sm font-black sm:text-base">Berkah Token</p>
                <p className="text-[11px] text-foreground-faint">
                  BRK / WETH · GIWA Sepolia
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <NetworkTag />
              <span className="hidden items-center gap-1.5 rounded-full border border-accent-foreground-2/25 bg-accent-foreground-2/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-accent-foreground-2 sm:inline-flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-foreground-2" />
                {t("demo.tag")}
              </span>
            </div>
          </div>

          <div className="relative mt-5 overflow-hidden rounded-2xl border border-line bg-subtle p-3">
            <div className="flex flex-wrap items-end justify-between gap-2 px-1">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-foreground-dim">
                  {t("demo.price")}
                </p>
                <p className="font-mono text-lg font-bold text-up sm:text-xl">
                  ${price.toFixed(5)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg bg-panel p-1">
                  {(["1H", "24H", "7D"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => changeRange(item)}
                      className={`rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                        range === item
                          ? "bg-accent/20 text-accent-foreground"
                          : "text-foreground-faint hover:text-foreground"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-foreground-dim">
                    {t("demo.change24h")}
                  </p>
                  <p
                    className={`font-mono text-sm font-bold ${
                      Number(change) >= 0 ? "text-up" : "text-down"
                    }`}
                  >
                    {Number(change) >= 0 ? "+" : ""}
                    {change}%
                  </p>
                </div>
              </div>
            </div>

            <svg
              viewBox="0 0 600 240"
              className="mt-3 h-40 w-full sm:h-48"
              role="img"
              aria-label={t("demo.chartAria")}
            >
              <defs>
                <linearGradient id="demo-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--color-up)" stopOpacity="0.35" />
                  <stop offset="1" stopColor="var(--color-up)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[36, 86, 136, 186].map((y) => (
                <line
                  key={y}
                  x1="10"
                  x2="590"
                  y1={y}
                  y2={y}
                  stroke="var(--color-grid)"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />
              ))}
              <path d={areaPath} fill="url(#demo-fill)" />
              <path
                d={linePath}
                fill="none"
                stroke="var(--color-up)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx={last.x} cy={last.y} r="10" fill="var(--color-up)" opacity="0.18" />
              <circle cx={last.x} cy={last.y} r="3.5" fill="var(--color-accent-foreground)" />
            </svg>

            <div className="pointer-events-none absolute right-5 top-16 hidden rounded-full border border-line bg-[var(--color-panel-solid)] px-2.5 py-1 font-mono text-[10px] text-foreground-faint sm:block">
              {t("demo.marker")}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-subtle p-3">
              <p className="text-[10px] uppercase tracking-wider text-foreground-dim">
                {t("demo.liquidity")}
              </p>
              <p className="mt-1 text-xs font-bold sm:text-sm">1,284 WETH</p>
            </div>
            <div className="rounded-xl bg-subtle p-3">
              <p className="text-[10px] uppercase tracking-wider text-foreground-dim">
                {t("demo.tvl")}
              </p>
              <p className="mt-1 text-xs font-bold sm:text-sm">$42.1K</p>
            </div>
            <div className="rounded-xl bg-subtle p-3">
              <p className="text-[10px] uppercase tracking-wider text-foreground-dim">
                {t("demo.graduation")}
              </p>
              <p className="mt-1 text-xs font-bold text-up sm:text-sm">62%</p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-foreground-muted">{t("demo.progressLabel")}</span>
              <span className="font-bold text-up">62%</span>
            </div>
            <div className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-track">
              <div className="h-full w-[62%] rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" />
              <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent" />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] text-foreground-dim">
              <span>{t("demo.firstBuyReady")}</span>
              <span>{t("demo.target")}</span>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-line bg-subtle p-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-panel p-1">
                <button
                  type="button"
                  onClick={() => setSide("buy")}
                  className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                    side === "buy"
                      ? "bg-accent text-ink"
                      : "text-foreground-muted hover:text-foreground"
                  }`}
                >
                  {t("demo.buy")}
                </button>
                <button
                  type="button"
                  onClick={() => setSide("sell")}
                  className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                    side === "sell"
                      ? "bg-cyan-400 text-ink"
                      : "text-foreground-muted hover:text-foreground"
                  }`}
                >
                  {t("demo.sell")}
                </button>
              </div>
              <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-panel px-3 py-2">
                <span className="text-[11px] text-foreground-muted">
                  {side === "buy" ? "WETH" : "BRK"}
                </span>
                <input
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  inputMode="decimal"
                  aria-label={t("demo.amountLabel")}
                  className="w-20 bg-transparent text-right text-sm font-bold text-foreground outline-none placeholder:text-foreground-dim"
                />
              </label>
              <button
                type="button"
                onClick={executeDemo}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-black text-ink transition hover:brightness-105"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                  <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
                </svg>
                {t("demo.execute")}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-foreground-muted">
              <span>
                {t("demo.quote")} <span className="font-semibold text-foreground">{quote}</span>
              </span>
              <span className="flex items-center gap-2">
                <span>{t("demo.slippage")}</span>
                <span className="text-up">{t("demo.tradeCount", { count: trades })}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute -left-3 top-24 hidden rounded-2xl border border-line bg-[var(--color-panel-solid)] px-4 py-3 shadow-xl backdrop-blur xl:block">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent/15 text-accent-foreground">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
              <path d="M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3Z" />
            </svg>
          </span>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-foreground-dim">{t("demo.curve")}</p>
            <p className="text-xs font-bold text-foreground">{t("demo.curvePair")}</p>
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute -right-2 bottom-32 hidden rounded-2xl border border-accent/25 bg-accent/10 px-4 py-3 shadow-xl backdrop-blur lg:block">
        <p className="text-[10px] uppercase tracking-wider text-accent-foreground/70">{t("demo.live")}</p>
        <p className="font-mono text-sm font-bold text-up">
          +{change}%
        </p>
      </div>

      {toast && (
        <div
          role="status"
          className="absolute bottom-4 left-1/2 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl border border-accent/30 bg-[var(--color-panel-solid)] px-4 py-3 text-center text-xs font-semibold text-accent-foreground shadow-2xl backdrop-blur"
        >
          {t(toast.key, { amount: toast.amount ?? "" })}
        </div>
      )}
    </div>
  );
}