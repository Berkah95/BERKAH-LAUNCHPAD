"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

type IconName =
  | "arrow"
  | "wallet"
  | "spark"
  | "chart"
  | "drop"
  | "lock"
  | "shield"
  | "check"
  | "zap"
  | "layers"
  | "menu"
  | "close"
  | "external"
  | "swap"
  | "globe"
  | "info";

const ICONS: Record<IconName, ReactNode> = {
  arrow: (
    <>
      <path d="M7 17 17 7M9 7h8v8" />
    </>
  ),
  wallet: (
    <>
      <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
      <path d="M3 10h18" />
      <circle cx="16.5" cy="14.5" r="1" />
    </>
  ),
  spark: (
    <>
      <path d="m12 3 1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4L12 3Z" />
      <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
    </>
  ),
  chart: (
    <>
      <path d="m4 19 5-5 3.5 3.5L20 7" />
      <path d="M15 7h5v5" />
    </>
  ),
  drop: (
    <>
      <path d="M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3Z" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  check: (
    <>
      <path d="m5 12 4.5 4.5L19 7" />
    </>
  ),
  zap: (
    <>
      <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 16 9 5 9-5" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </>
  ),
  close: (
    <>
      <path d="m6 6 12 12M18 6 6 18" />
    </>
  ),
  external: (
    <>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
    </>
  ),
  swap: (
    <>
      <path d="M4 8h13l-3-3M20 16H7l3 3" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3Z" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
};

function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

function NetworkTag({ withChainId = true }: { withChainId?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-200">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
      </span>
      GIWA Sepolia{withChainId ? " · 91342" : ""}
    </span>
  );
}

const shortAddress = (value: string) =>
  value.length > 12 ? `${value.slice(0, 6)}...${value.slice(-4)}` : value;

type Project = {
  id: string;
  name: string;
  symbol: string;
  description: string;
  status: "Konsep" | "Berjalan";
  avatar: string;
  bar: string;
  accent: string;
  progress: number;
  tvl: string;
  note: string;
};

const projects: Project[] = [
  {
    id: "berkah-token",
    name: "Berkah Token",
    symbol: "BRK",
    description:
      "Token komunitas untuk membangun layanan, budaya, dan ekonomi lokal di ekosistem GIWA.",
    status: "Konsep",
    avatar: "/avatars/berkah.svg",
    bar: "from-emerald-400 to-teal-300",
    accent: "text-emerald-300",
    progress: 38,
    tvl: "$18.4K",
    note: "Target awal",
  },
  {
    id: "giwa-community",
    name: "GIWA Community",
    symbol: "GIWA",
    description:
      "Komunitas terpusat yang mengorganisasi perjalanan protokol, events, dan pengembangan builder.",
    status: "Berjalan",
    avatar: "/avatars/giwa.svg",
    bar: "from-cyan-400 to-emerald-400",
    accent: "text-cyan-300",
    progress: 64,
    tvl: "$62.8K",
    note: "Curve aktif",
  },
  {
    id: "future-builder",
    name: "Future Builder",
    symbol: "FTR",
    description:
      "Pabrik prototipe untuk builder: tools open source, hackathon, dan uji coba fitur baru.",
    status: "Konsep",
    avatar: "/avatars/future.svg",
    bar: "from-violet-400 to-indigo-400",
    accent: "text-violet-300",
    progress: 22,
    tvl: "$9.1K",
    note: "Proposal",
  },
];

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

function LaunchDemo() {
  const [range, setRange] = useState<Range>("24H");
  const [series, setSeries] = useState<number[]>(() => makeSeries("24H"));
  const [side, setSide] = useState<Side>("buy");
  const [amount, setAmount] = useState("0.05");
  const [trades, setTrades] = useState(0);
  const [toast, setToast] = useState("");

  function changeRange(next: Range) {
    setRange(next);
    setSeries(makeSeries(next));
  }

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const price = series[series.length - 1];
  const firstPrice = series[0];
  const change = ((price / firstPrice - 1) * 100).toFixed(2);
  const numericAmount = Number(amount);
  const validAmount = Number.isFinite(numericAmount) && numericAmount > 0;

  const quote = !validAmount
    ? "Isi jumlah lebih dari 0"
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
      setToast("Masukkan jumlah lebih dari 0 untuk simulasi.");
      return;
    }
    const next = [...series];
    const current = next[next.length - 1];
    next[next.length - 1] = Number(
      (current * (side === "buy" ? 1.012 : 0.988)).toFixed(5),
    );
    setSeries(next);
    setTrades((count) => count + 1);
    setToast(
      `Demo ${side === "buy" ? "beli" : "jual"} · ${amount} ${
        side === "buy" ? "WETH" : "BRK"
      } · tidak ada transaksi on-chain`,
    );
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
                <p className="text-[11px] text-slate-400">BRK / WETH · GIWA Sepolia</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <NetworkTag />
              <span className="hidden items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-200 sm:inline-flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />
                Demo
              </span>
            </div>
          </div>

          <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/10 bg-black/25 p-3">
            <div className="flex flex-wrap items-end justify-between gap-2 px-1">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Harga demo</p>
                <p className="font-mono text-lg font-bold text-emerald-200 sm:text-xl">
                  ${price.toFixed(5)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-lg bg-white/5 p-1">
                  {(["1H", "24H", "7D"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => changeRange(item)}
                      className={`rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                        range === item
                          ? "bg-emerald-400/20 text-emerald-200"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">24 jam</p>
                  <p
                    className={`font-mono text-sm font-bold ${
                      Number(change) >= 0 ? "text-emerald-300" : "text-rose-300"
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
              aria-label="Grafik harga demo BRK"
            >
              <defs>
                <linearGradient id="demo-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#34d399" stopOpacity="0.35" />
                  <stop offset="1" stopColor="#34d399" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[36, 86, 136, 186].map((y) => (
                <line
                  key={y}
                  x1="10"
                  x2="590"
                  y1={y}
                  y2={y}
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />
              ))}
              <path d={areaPath} fill="url(#demo-fill)" />
              <path
                d={linePath}
                fill="none"
                stroke="#34d399"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx={last.x} cy={last.y} r="10" fill="#34d399" opacity="0.18" />
              <circle cx={last.x} cy={last.y} r="3.5" fill="#a7f3d0" />
            </svg>

            <div className="pointer-events-none absolute right-5 top-16 hidden rounded-full border border-white/10 bg-[#030a08]/80 px-2.5 py-1 font-mono text-[10px] text-slate-400 sm:block">
              ALC pre-graduation
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Likuiditas</p>
              <p className="mt-1 text-xs font-bold sm:text-sm">1,284 WETH</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">TVL</p>
              <p className="mt-1 text-xs font-bold sm:text-sm">$42.1K</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Graduasi</p>
              <p className="mt-1 text-xs font-bold text-emerald-300 sm:text-sm">62%</p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Progress graduasi</span>
              <span className="font-bold text-emerald-300">62%</span>
            </div>
            <div className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-[62%] rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" />
              <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent" />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
              <span>First buy siap</span>
              <span>Target: 0.001 WETH</span>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1">
                <button
                  type="button"
                  onClick={() => setSide("buy")}
                  className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                    side === "buy"
                      ? "bg-emerald-400 text-ink"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Beli
                </button>
                <button
                  type="button"
                  onClick={() => setSide("sell")}
                  className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                    side === "sell"
                      ? "bg-cyan-400 text-ink"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Jual
                </button>
              </div>
              <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                <span className="text-[11px] text-slate-400">
                  {side === "buy" ? "WETH" : "BRK"}
                </span>
                <input
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  inputMode="decimal"
                  aria-label="Jumlah simulasi"
                  className="w-20 bg-transparent text-right text-sm font-bold text-white outline-none placeholder:text-slate-600"
                />
              </label>
              <button
                type="button"
                onClick={executeDemo}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-black text-ink transition hover:bg-emerald-300"
              >
                <Icon name="zap" className="h-4 w-4" />
                Eksekusi
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>
                Quote: <span className="font-semibold text-slate-200">{quote}</span>
              </span>
              <span className="flex items-center gap-2">
                <span>Slippage 0.5%</span>
                <span className="text-emerald-300">{trades} demo trade</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute -left-3 top-24 hidden rounded-2xl border border-white/10 bg-[#061411]/90 px-4 py-3 shadow-xl backdrop-blur xl:block">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300">
            <Icon name="drop" className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Curve</p>
            <p className="text-xs font-bold text-slate-200">ALC / BRK</p>
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute -right-2 bottom-32 hidden rounded-2xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 shadow-xl backdrop-blur lg:block">
        <p className="text-[10px] uppercase tracking-wider text-emerald-200/70">Live demo</p>
        <p className="font-mono text-sm font-bold text-emerald-200">
          +{change}%
        </p>
      </div>

      {toast && (
        <div
          role="status"
          className="absolute bottom-4 left-1/2 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl border border-emerald-400/30 bg-[#061411]/95 px-4 py-3 text-center text-xs font-semibold text-emerald-100 shadow-2xl backdrop-blur"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function ProjectModal({ project, onClose }: { project: Project; onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detail ${project.name}`}
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="glass-strong max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-3xl">
        <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-emerald-400" />
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <Image
                src={project.avatar}
                alt={`Avatar ${project.name}`}
                width={64}
                height={64}
                unoptimized
                className="h-16 w-16 rounded-2xl border border-white/15 object-cover"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-2xl font-black">{project.name}</h3>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      project.status === "Berjalan"
                        ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                        : "border-white/15 bg-white/5 text-slate-300"
                    }`}
                  >
                    {project.status}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-slate-400">{project.symbol} / WETH</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail proyek"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-300"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-5 text-sm leading-7 text-slate-300">{project.description}</p>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">TVL</p>
              <p className="mt-1 text-sm font-bold">{project.tvl}</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Likuiditas</p>
              <p className="mt-1 text-sm font-bold">{project.progress}%</p>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Jaringan</p>
              <p className="mt-1 text-[11px] font-bold text-emerald-300">GIWA Sepolia</p>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Progress target awal</span>
              <span className={`font-bold ${project.accent}`}>{project.progress}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${project.bar}`}
                style={{ width: `${project.progress}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500">{project.note}</p>
          </div>

          <div className="mt-5 rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4 text-xs leading-6 text-slate-300">
            <p className="flex items-center gap-2 font-bold text-cyan-200">
              <Icon name="info" className="h-4 w-4" />
              Status proyek
            </p>
            <p className="mt-2">
              Ini desain konsep untuk demo. Token belum diterbitkan dan likuiditas bukan
              aset nyata. Gunakan console launchpad untuk membuat token dan first buy di
              GIWA Sepolia.
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link
              href="/launchpad"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-400 px-5 py-3 text-sm font-bold text-ink transition hover:bg-emerald-300"
            >
              Buka console launchpad
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-full border border-white/15 px-5 py-3 text-sm font-bold text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-300"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateModal({
  open,
  onClose,
  preview,
  onPreview,
}: {
  open: boolean;
  onClose: () => void;
  preview: { name: string; symbol: string } | null;
  onPreview: (name: string, symbol: string) => void;
}) {
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");

  if (!open) return null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !symbol.trim()) return;
    onPreview(name.trim(), symbol.trim().toUpperCase());
    setName("");
    setSymbol("");
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Buat proyek"
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="glass-strong w-full max-w-md rounded-t-3xl p-6 shadow-2xl sm:rounded-3xl sm:p-8">
        {preview ? (
          <>
            <div className="text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-400 text-ink">
                <Icon name="check" className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-2xl font-black">Preview siap</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                {preview.name} ({preview.symbol}) sudah siap direview di console. Tidak ada
                token diterbitkan dan tidak ada transaksi terkirim.
              </p>
            </div>
            <div className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-4 font-mono text-xs">
              <p className="text-slate-400">Nama</p>
              <p className="mt-1 font-bold text-slate-200">{preview.name}</p>
              <p className="mt-3 text-slate-400">Symbol</p>
              <p className="mt-1 font-bold text-emerald-300">{preview.symbol}</p>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link
                href="/launchpad"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-400 px-5 py-3 text-sm font-bold text-ink transition hover:bg-emerald-300"
              >
                Buka console
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-full border border-white/15 px-5 py-3 text-sm font-bold text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-300"
              >
                Tutup
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-emerald-400">Local preview</p>
                <h2 className="mt-1 text-2xl font-black">Buat proyek</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup form buat proyek"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-300"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Isi nama dan symbol untuk membuat pratinjau. Pratinjau ini tidak mengirim
              transaksi dan tidak menerbitkan token.
            </p>
            <form onSubmit={submit} className="mt-6">
              <label className="block text-sm font-semibold">
                Nama proyek
                <input
                  required
                  maxLength={40}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Contoh: Berkah Token"
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
                />
              </label>
              <label className="mt-4 block text-sm font-semibold">
                Symbol token
                <input
                  required
                  maxLength={10}
                  pattern="[A-Za-z0-9]+"
                  value={symbol}
                  onChange={(event) => setSymbol(event.target.value.toUpperCase())}
                  placeholder="BRK"
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm uppercase text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
                />
              </label>
              <button
                type="submit"
                className="mt-6 w-full rounded-full bg-emerald-400 px-6 py-3 text-sm font-black text-ink transition hover:bg-emerald-300"
              >
                Pratinjau proyek
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const [account, setAccount] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [filter, setFilter] = useState<"Semua" | "Konsep" | "Berjalan">("Semua");
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [preview, setPreview] = useState<{ name: string; symbol: string } | null>(null);
  const [mode, setMode] = useState<"launchpad" | "dex">("launchpad");

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setActiveProject(null);
      setCreateOpen(false);
      setPreview(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function connectWallet() {
    if (!window.ethereum) {
      setNotice(
        "Dompet tidak terdeteksi. Pasang MetaMask atau wallet EVM lain, lalu muat ulang halaman.",
      );
      return;
    }
    try {
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      const chain = (await window.ethereum.request({ method: "eth_chainId" })) as string;

      let current = accounts;
      if (Number(chain) !== 91342) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: "0x164ce" }],
          });
        } catch {
          setNotice(
            "Ganti jaringan ke GIWA Sepolia (Chain ID 91342) di dompet, lalu coba lagi.",
          );
          return;
        }
        current = (await window.ethereum.request({
          method: "eth_requestAccounts",
        })) as string[];
      }

      if (!current[0]) throw new Error("Wallet tidak mengembalikan akun.");
      setAccount(current[0]);
      setNotice(`Wallet terhubung: ${shortAddress(current[0])} · GIWA Sepolia`);
    } catch {
      setNotice("Koneksi wallet dibatalkan atau gagal. Coba lagi.");
    }
  }

  function disconnect() {
    setAccount(null);
    setNotice("Wallet dipisahkan dari halaman ini.");
  }

  const filteredProjects =
    filter === "Semua"
      ? projects
      : projects.filter((project) => project.status === filter);

  return (
    <main id="top" className="relative min-h-screen overflow-x-hidden bg-ink text-white">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(52,211,153,0.16),transparent_42%),radial-gradient(circle_at_85%_0%,rgba(34,211,238,0.14),transparent_38%),radial-gradient(circle_at_50%_100%,rgba(16,185,129,0.1),transparent_50%)]" />
        <div className="grid-bg absolute inset-0 opacity-60" />
      </div>

      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#030a08]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-6">
          <a href="#top" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-300 to-cyan-400 text-sm font-black text-ink shadow-lg shadow-emerald-500/20">
              B
            </span>
            <span className="text-lg font-black tracking-tight">
              BERKAH<span className="text-emerald-400">.</span>
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-sm text-slate-300 md:flex">
            <a href="#proyek" className="transition hover:text-emerald-300">
              Proyek
            </a>
            <a href="#cara-kerja" className="transition hover:text-emerald-300">
              Cara kerja
            </a>
            <a href="#dex-launchpad" className="transition hover:text-emerald-300">
              Launchpad & DEX
            </a>
            <a href="#tentang" className="transition hover:text-emerald-300">
              Tentang
            </a>
            <Link href="/launchpad" className="transition hover:text-emerald-300">
              Console
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={account ? disconnect : connectWallet}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-200 transition hover:border-emerald-300 hover:bg-emerald-400/20 sm:px-4 sm:text-sm"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  account ? "bg-emerald-400" : "bg-slate-500"
                }`}
              />
              <span className="sm:hidden">
                {account ? shortAddress(account).slice(0, 8) : "Wallet"}
              </span>
              <span className="hidden sm:inline">
                {account ? `Disconnect · ${shortAddress(account)}` : "Connect Wallet"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-300 md:hidden"
            >
              <Icon name={menuOpen ? "close" : "menu"} className="h-5 w-5" />
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav className="border-t border-white/10 bg-[#061411]/95 px-5 py-4 backdrop-blur-xl md:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-1 text-sm">
              <a
                href="#proyek"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-3 text-slate-300 transition hover:bg-white/5 hover:text-emerald-300"
              >
                Proyek
              </a>
              <a
                href="#cara-kerja"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-3 text-slate-300 transition hover:bg-white/5 hover:text-emerald-300"
              >
                Cara kerja
              </a>
              <a
                href="#dex-launchpad"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-3 text-slate-300 transition hover:bg-white/5 hover:text-emerald-300"
              >
                Launchpad & DEX
              </a>
              <a
                href="#tentang"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-3 text-slate-300 transition hover:bg-white/5 hover:text-emerald-300"
              >
                Tentang
              </a>
              <Link
                href="/launchpad"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-3 font-bold text-emerald-300 transition hover:bg-white/5"
              >
                Buka console
              </Link>
            </div>
          </nav>
        )}
      </header>

      <section className="relative mx-auto max-w-7xl px-5 pb-16 pt-24 sm:px-6 lg:pb-24 lg:pt-32">
        <div className="grid items-center gap-14 lg:grid-cols-[1.02fr_0.98fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              GIWA ecosystem · Launchpad + DEX
            </div>

            <h1 className="mt-6 text-[2.6rem] font-black leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl">
              Ide kamu.
              <br />
              Token kamu.
              <br />
              <span className="text-neon">Peluncuran kamu.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
              Launchpad dan DEX terpadu untuk proyek komunitas di GIWA Sepolia. Buat
              token, amankan likuiditas, dan tukar aset tanpa meninggalkan ekosistem.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  document.getElementById("proyek")?.scrollIntoView({ behavior: "smooth" })
                }
                className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-6 py-3.5 text-sm font-black text-ink transition hover:bg-emerald-300"
              >
                Eksplorasi proyek
                <Icon name="arrow" className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  setCreateOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:border-emerald-400/60 hover:text-emerald-300"
              >
                Buat proyek
                <Icon name="spark" className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="zap" className="h-3.5 w-3.5 text-emerald-300" />
                Atomic creation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="lock" className="h-3.5 w-3.5 text-emerald-300" />
                Wallet-ready
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="shield" className="h-3.5 w-3.5 text-emerald-300" />
                Tanpa private key di app
              </span>
            </div>

            <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
              GIWA Sepolia · Chain ID 91342 · Prototype testnet
            </p>
          </div>

          <LaunchDemo />
        </div>
      </section>

      <section className="border-y border-white/10 bg-white/[0.02]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 py-8 sm:px-6 lg:grid-cols-4 lg:py-10">
          {[
            ["01", "Dua produk", "Launchpad dan DEX dalam satu alur.", "layers"],
            ["02", "Atomic creation", "Token, ALC, dan first buy dalam satu transaksi.", "zap"],
            ["03", "GIWA Sepolia", "Testnet resmi dengan Chain ID 91342.", "globe"],
            ["04", "Wallet-first", "Tanda tangan dilakukan dompet pengguna.", "wallet"],
          ].map(([number, title, body, icon]) => (
            <div key={number} className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
                <Icon name={icon as IconName} className="h-4 w-4" />
              </span>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  {number}
                </p>
                <p className="mt-1 text-sm font-bold text-slate-100">{title}</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="proyek" className="mx-auto max-w-7xl px-5 py-20 sm:px-6 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-400">
              The ecosystem
            </p>
            <h2 className="mt-3 text-3xl font-black sm:text-4xl lg:text-5xl">
              Jelajahi proyek<span className="text-emerald-400">.</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">
              Temukan ide yang sedang dibangun untuk GIWA. Setiap kartu menampilkan
              ilustrasi likuiditas dan jaringan testnet.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["Semua", "Konsep", "Berjalan"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
                  filter === item
                    ? "border-emerald-400/60 bg-emerald-400/15 text-emerald-200"
                    : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-emerald-400/40 hover:text-slate-200"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              className="group glass flex flex-col overflow-hidden rounded-3xl transition duration-300 hover:-translate-y-1 hover:border-emerald-400/40 hover:shadow-[0_28px_70px_-35px_rgba(52,211,153,0.5)]"
            >
              <div className="p-5 pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Image
                        src={project.avatar}
                        alt={`Avatar ${project.name}`}
                        width={56}
                        height={56}
                        unoptimized
                        className="h-14 w-14 rounded-2xl border border-white/15 object-cover"
                      />
                      <span
                        className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-[#061411] ${
                          project.status === "Berjalan" ? "bg-emerald-400" : "bg-slate-500"
                        }`}
                      />
                    </div>
                    <div>
                      <h3 className="text-lg font-black">{project.name}</h3>
                      <p className="font-mono text-[11px] text-slate-400">
                        {project.symbol} / WETH
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${
                      project.status === "Berjalan"
                        ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                        : "border-white/15 bg-white/5 text-slate-400"
                    }`}
                  >
                    {project.status}
                  </span>
                </div>
                <p className="mt-4 min-h-16 text-sm leading-6 text-slate-400">
                  {project.description}
                </p>
              </div>

              <div className="flex flex-1 flex-col p-5 pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Likuiditas</span>
                  <span className="font-bold text-slate-200">{project.tvl}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${project.bar}`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px]">
                  <span className="text-slate-500">{project.note}</span>
                  <span className="font-mono text-slate-400">{project.progress}%</span>
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 pt-5">
                  <NetworkTag withChainId={false} />
                  <button
                    type="button"
                    onClick={() => setActiveProject(project)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-400/10 px-3 py-2 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-400 hover:text-ink"
                  >
                    Detail
                    <Icon name="arrow" className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-xs leading-6 text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Angka dan grafik bersifat ilustrasi. Proyek yang ditampilkan adalah konsep
            demo, bukan token atau likuiditas terdeploy.
          </p>
          <button
            type="button"
            onClick={() => setFilter("Semua")}
            className="w-fit rounded-full border border-white/10 px-3 py-1.5 text-slate-400 transition hover:border-emerald-400/40 hover:text-emerald-300"
          >
            Tampilkan semua
          </button>
        </div>
      </section>

      <section id="cara-kerja" className="border-y border-white/10 bg-[#061411]/70">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-6 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-400">
              Simple by design
            </p>
            <h2 className="mt-3 text-3xl font-black sm:text-4xl lg:text-5xl">
              Dari ide ke ecosystem<span className="text-emerald-400">.</span>
            </h2>
            <p className="mt-4 text-sm leading-7 text-slate-400">
              Tiga langkah, satu alur yang jelas. Semua tindakan on-chain dilakukan
              setelah Anda meninjau dan menandatangani di dompet.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              {
                number: "01",
                title: "Connect",
                body: "Hubungkan wallet EVM dan pastikan jaringan yang aktif GIWA Sepolia (Chain ID 91342).",
                icon: "wallet" as IconName,
              },
              {
                number: "02",
                title: "Prepare",
                body: "Isi nama, symbol, supply, ambang graduasi, dan first buy. Template aktif dipilih dari registry.",
                icon: "layers" as IconName,
              },
              {
                number: "03",
                title: "Review & launch",
                body: "Tinjau rencana dan hash, tanda tangan di dompet, lalu pantau receipt dan hasil first buy.",
                icon: "shield" as IconName,
              },
            ].map((step) => (
              <div
                key={step.number}
                className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-emerald-400/40"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-400/10 blur-2xl transition group-hover:bg-emerald-400/20" />
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300">
                    <Icon name={step.icon} className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs text-slate-500">{step.number}</span>
                </div>
                <h3 className="mt-6 text-xl font-black">{step.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-400">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="dex-launchpad" className="mx-auto max-w-7xl px-5 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-400">
            Launchpad + DEX
          </p>
          <h2 className="mt-3 text-3xl font-black sm:text-4xl lg:text-5xl">
            Satu ekosistem,
            <br />
            <span className="text-neon">dua pintu masuk.</span>
          </h2>
          <p className="mt-4 text-sm leading-7 text-slate-400">
            Buat dan lima belaskan proyek di launchpad, lalu tukar aset di curve ALC
            pre-graduation dari alam yang sama.
          </p>
        </div>

        <div className="mt-10 flex justify-center">
          <div className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => setMode("launchpad")}
              className={`rounded-full px-5 py-2 text-xs font-bold transition ${
                mode === "launchpad"
                  ? "bg-emerald-400 text-ink"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Launchpad
            </button>
            <button
              type="button"
              onClick={() => setMode("dex")}
              className={`rounded-full px-5 py-2 text-xs font-bold transition ${
                mode === "dex"
                  ? "bg-cyan-400 text-ink"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              DEX
            </button>
          </div>
        </div>

        <div className="mt-8">
          {mode === "launchpad" ? (
            <div className="glass group overflow-hidden rounded-3xl">
              <div className="h-1 w-full bg-gradient-to-r from-emerald-400 to-cyan-400" />
              <div className="p-6 sm:p-9">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400/15 text-emerald-300">
                      <Icon name="zap" className="h-6 w-6" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-2xl font-black">Launchpad</h3>
                        <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                          Atomic
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">Buat token & first buy</p>
                    </div>
                  </div>
                  <NetworkTag withChainId={false} />
                </div>

                <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300">
                  Jalankan Config, token + ALC, dan first buy dalam satu transaksi.
                  Config owner, Creator, dan payer harus wallet yang sama. First buy
                  memakai WETH dengan minimum output.
                </p>

                <ol className="mt-6 grid gap-3 sm:grid-cols-3">
                  {[
                    ["Config", "Daftar parameter dan kebijakan"],
                    ["Token + ALC", "Kontrak token dan curve"],
                    ["First buy", "Pembayaran WETH awal"],
                  ].map(([step, detail], index) => (
                    <li
                      key={step}
                      className="rounded-2xl border border-white/10 bg-black/25 p-4"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                        Step 0{index + 1}
                      </p>
                      <p className="mt-2 text-sm font-bold">{step}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-400">{detail}</p>
                    </li>
                  ))}
                </ol>

                <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-4 font-mono text-[11px] leading-6 text-slate-400">
                  <p className="text-emerald-300">CONFIG → TOKEN + ALC → FIRST BUY</p>
                  <p className="mt-1">1 transaksi · verifikasi receipt · review hash dulu</p>
                </div>

                <Link
                  href="/launchpad"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-400 px-6 py-3 text-sm font-black text-ink transition hover:bg-emerald-300"
                >
                  Buka console launchpad
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="glass group overflow-hidden rounded-3xl">
              <div className="h-1 w-full bg-gradient-to-r from-cyan-400 to-emerald-400" />
              <div className="p-6 sm:p-9">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan-400/15 text-cyan-300">
                      <Icon name="swap" className="h-6 w-6" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-2xl font-black">DEX ALC</h3>
                        <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-cyan-300">
                          Pre-graduation
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">Swap WETH ↔ token</p>
                    </div>
                  </div>
                  <NetworkTag withChainId={false} />
                </div>

                <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300">
                  Tukar WETH ke token di curve ALC pre-graduation. Console menampilkan
                  quote, minimum output, dan slippage; hasil swap diverifikasi dari
                  receipt sebelum ditampilkan.
                </p>

                <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-4 font-mono text-[11px] leading-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-slate-400">Quote contoh</span>
                    <span className="font-bold text-emerald-200">0.05 WETH → ~1,189 BRK</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 text-slate-400">
                    <span>Minimum out</span>
                    <span className="text-slate-200">~1,183 BRK · slippage 0.5%</span>
                  </div>
                </div>

                <ul className="mt-6 space-y-2.5 text-sm text-slate-300">
                  {[
                    "Quote dan minimum output sebelum menandatangani",
                    "Approval dan swap ditangani SDK",
                    "Output dicek di block receipt",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                      {item}
                    </li>
                  ))}
                </ul>

                <Link
                  href="/launchpad"
                  className="mt-6 inline-flex items-center gap-2 rounded-full border border-cyan-400/40 px-6 py-3 text-sm font-bold text-cyan-200 transition hover:bg-cyan-400/10 hover:text-cyan-100"
                >
                  Buka console DEX
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <section id="tentang" className="mx-auto max-w-7xl px-5 pb-20 sm:px-6 lg:pb-28">
        <div className="relative overflow-hidden rounded-[2rem] border border-emerald-400/20 bg-gradient-to-br from-emerald-400/15 via-ink-2 to-cyan-400/10 px-6 py-14 text-center sm:px-12">
          <div className="grid-bg pointer-events-none absolute inset-0 opacity-50" />
          <div className="relative">
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-300">
              Ready to build?
            </p>
            <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-black sm:text-4xl lg:text-5xl">
              Proyek berikutnya
              <br />
              dimulai dari satu ide.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-300">
              Berkah Launchpad menghadirkan pengalaman launch yang sederhana untuk
              ekosistem GIWA. Mulai dari pratinjau, lalu review sebelum apa pun
              ditandatangani.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/launchpad"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-7 py-3.5 text-sm font-black text-ink transition hover:bg-emerald-300"
              >
                Mulai di console
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  setCreateOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-7 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:border-emerald-400/60 hover:text-emerald-300"
              >
                Buat proyek
                <Icon name="spark" className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 px-5 py-10 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-emerald-300 to-cyan-400 text-xs font-black text-ink">
                B
              </span>
              <span className="text-sm font-black tracking-tight">
                BERKAH<span className="text-emerald-400">.</span> LAUNCHPAD
              </span>
            </div>
            <p className="mt-3 max-w-sm text-xs leading-5 text-slate-500">
              Launchpad dan DEX komunitas untuk ekosistem GIWA. Prototype testnet.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
            <a href="#proyek" className="transition hover:text-emerald-300">
              Proyek
            </a>
            <a href="#cara-kerja" className="transition hover:text-emerald-300">
              Cara kerja
            </a>
            <a href="#dex-launchpad" className="transition hover:text-emerald-300">
              Launchpad & DEX
            </a>
            <Link href="/launchpad" className="transition hover:text-emerald-300">
              Console
            </Link>
          </nav>
        </div>
        <div className="mx-auto mt-8 max-w-7xl border-t border-white/10 pt-6">
          <div className="flex flex-col gap-2 text-[10px] leading-5 text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © 2026 Berkah Launchpad · GIWA Sepolia (91342) · Prototype testnet, bukan
              produksi.
            </p>
            <p>Angka, grafik, dan proyek bersifat ilustrasi. Bukan ajaran investasi.</p>
          </div>
        </div>
      </footer>

      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-[90] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-2xl border border-emerald-400/30 bg-[#061411]/95 p-4 text-sm leading-6 text-emerald-100 shadow-2xl backdrop-blur"
        >
          {notice}
        </div>
      )}

      {activeProject && (
        <ProjectModal
          project={activeProject}
          onClose={() => setActiveProject(null)}
        />
      )}

      <CreateModal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setPreview(null);
        }}
        preview={preview}
        onPreview={(name, symbol) => setPreview({ name, symbol })}
      />
    </main>
  );
}