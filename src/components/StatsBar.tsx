"use client";

import { useSettings, type MessageKey } from "@/lib/i18n";

function Icon({
  name,
  className = "h-4 w-4",
}: {
  name: "volume" | "projects" | "lock" | "globe";
  className?: string;
}) {
  const paths = {
    volume: <><path d="M4 20h4v-6H4v6Zm7 0h4V4h-4v16Zm7 0h4v-9h-4v9Z" /></>,
    projects: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2.5" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3Z" /></>,
  } as const;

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
      {paths[name]}
    </svg>
  );
}

const metrics: {
  key: MessageKey;
  value: string;
  note: MessageKey;
  icon: "volume" | "projects" | "lock" | "globe";
}[] = [
  { key: "metrics.volume.label", value: "$128.4M", note: "metrics.volume.note", icon: "volume" as const },
  { key: "metrics.projects.label", value: "128", note: "metrics.projects.note", icon: "projects" as const },
  { key: "metrics.liquidity.label", value: "$42.1M", note: "metrics.liquidity.note", icon: "lock" as const },
  { key: "metrics.network.label", value: "GIWA SEPOLIA", note: "metrics.chainId", icon: "globe" as const },
];

export default function StatsBar() {
  const { t } = useSettings();

  return (
    <section aria-labelledby="metrics-title" className="relative border-y border-line bg-canvas-2">
      <div className="mx-auto max-w-7xl px-5 py-6 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-panel p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl" />

          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="metrics-title"
                className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-accent-foreground"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
                {t("metrics.eyebrow")}
              </h2>
              <span className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-accent-foreground">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
                </span>
                {t("metrics.live")}
              </span>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4">
              {metrics.map((metric) => (
                <div key={metric.key} className="min-w-0">
                  <dt className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-foreground-muted">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-accent/20 bg-accent/10 text-accent-foreground">
                      <Icon name={metric.icon} className="h-3.5 w-3.5" />
                    </span>
                    <span className="truncate">{t(metric.key)}</span>
                  </dt>
                  <dd className="mt-2 text-lg font-black leading-tight text-foreground sm:text-xl">
                    {metric.value}
                  </dd>
                  <dd className="mt-1 text-[10px] leading-4 text-foreground-dim">{t(metric.note)}</dd>
                </div>
              ))}
            </dl>

            <p className="mt-4 border-t border-line pt-3 text-[10px] leading-5 text-foreground-dim">
              {t("metrics.note")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}