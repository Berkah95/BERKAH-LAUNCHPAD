"use client";

import Image from "next/image";
import NetworkTag from "@/components/NetworkTag";
import { useSettings } from "@/lib/i18n";
import type { Project } from "@/lib/projects";

function Icon({
  name,
  className = "h-4 w-4",
}: {
  name: "activity" | "arrow" | "spark" | "swap";
  className?: string;
}) {
  const paths = {
    activity: <path d="M3 12h4l2.5-5 4 10 2.5-5h6" />,
    arrow: <path d="M7 17 17 7M9 7h8v8" />,
    spark: <path d="m12 3 1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4L12 3Z" />,
    swap: <><path d="M4 8h13l-3-3M20 16H7l3 3" /></>,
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

export default function ProjectCard({
  project,
  onDetail,
  onQuick,
}: {
  project: Project;
  onDetail: (project: Project) => void;
  onQuick: (project: Project) => void;
}) {
  const { t } = useSettings();
  const live = project.status === "live";

  return (
    <article className="group glass flex flex-col overflow-hidden rounded-3xl transition duration-300 hover:-translate-y-1 hover:border-accent/40 hover:shadow-[0_28px_70px_-35px_rgba(52,211,153,0.5)]">
      <div className="p-5 pb-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Image
                src={project.avatar}
                alt={`Logo ${project.name}`}
                width={56}
                height={56}
                unoptimized
                loading="eager"
                className="h-14 w-14 rounded-2xl border border-line object-cover"
              />
              <span
                className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-canvas ${
                  live ? "bg-accent" : "bg-foreground-dim"
                }`}
              />
            </div>
            <div>
              <h3 className="text-lg font-black text-foreground">{project.name}</h3>
              <p className="font-mono text-[11px] text-foreground-faint">
                {project.symbol} / WETH
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${
              live
                ? "border-accent/30 bg-accent/10 text-accent-foreground"
                : "border-line bg-panel text-foreground-muted"
            }`}
          >
            {t(live ? "project.status.live" : "project.status.concept")}
          </span>
        </div>

        <p className="mt-4 min-h-16 text-sm leading-6 text-foreground-muted">
          {t(project.descriptionKey)}
        </p>
      </div>

      <div className="flex flex-1 flex-col p-5 pt-4">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-subtle p-3">
            <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-foreground-dim">
              <Icon name="activity" className="h-3 w-3" />
              {t("metrics.apy")}
            </p>
            <p className="mt-1 text-sm font-black text-up">{project.apy}</p>
          </div>
          <div className="rounded-xl bg-subtle p-3">
            <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-foreground-dim">
              <Icon name="swap" className="h-3 w-3" />
              {t("metrics.volume.short")}
            </p>
            <p className="mt-1 text-sm font-black text-foreground">{project.volume}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-foreground-muted">{t("common.liquidity")}</span>
          <span className="font-bold text-foreground">{project.tvl}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-track">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${project.bar}`}
            style={{ width: `${project.progress}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[10px]">
          <span className="text-foreground-dim">{t(project.noteKey)}</span>
          <span className="font-mono text-foreground-faint">{project.progress}%</span>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-2">
            <NetworkTag withChainId={false} />
            <button
              type="button"
              onClick={() => onDetail(project)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-2 text-[11px] font-bold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
            >
              {t("common.detail")}
              <Icon name="arrow" className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onQuick(project)}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent/10 px-4 py-2.5 text-xs font-bold text-accent-foreground transition hover:bg-accent hover:text-ink"
          >
            <Icon name={live ? "swap" : "spark"} className="h-4 w-4" />
            {live
              ? t("projects.quick.swap", { symbol: project.symbol })
              : t("projects.quick.preview")}
          </button>
        </div>
      </div>
    </article>
  );
}