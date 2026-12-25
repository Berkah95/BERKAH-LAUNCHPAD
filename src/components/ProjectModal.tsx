"use client";

import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/projects";
import { useSettings } from "@/lib/i18n";

function Icon({ name, className = "h-4 w-4" }: { name: "close" | "check" | "info"; className?: string }) {
  const paths = {
    close: <path d="m6 6 12 12M18 6 6 18" />,
    check: <path d="m5 12 4.5 4.5L19 7" />,
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
  } as const;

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
      {paths[name]}
    </svg>
  );
}

export default function ProjectModal({
  project,
  onClose,
}: {
  project: Project;
  onClose: () => void;
}) {
  const { t } = useSettings();
  const live = project.status === "live";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("modal.project.label", { name: project.name })}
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
                className="h-16 w-16 rounded-2xl border border-line object-cover"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-2xl font-black text-foreground">{project.name}</h3>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      live
                        ? "border-accent/30 bg-accent/10 text-accent-foreground"
                        : "border-line bg-panel text-foreground-muted"
                    }`}
                  >
                    {t(live ? "project.status.live" : "project.status.concept")}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-foreground-faint">
                  {t("modal.project.pair", { symbol: project.symbol })}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("modal.project.closeAria")}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-5 text-sm leading-7 text-foreground-muted">
            {t(project.descriptionKey)}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-subtle p-3">
              <p className="text-[10px] uppercase tracking-wider text-foreground-dim">
                {t("modal.project.tvl")}
              </p>
              <p className="mt-1 text-sm font-bold text-foreground">{project.tvl}</p>
            </div>
            <div className="rounded-xl bg-subtle p-3">
              <p className="text-[10px] uppercase tracking-wider text-foreground-dim">
                {t("modal.project.liquidity")}
              </p>
              <p className="mt-1 text-sm font-bold text-foreground">{project.progress}%</p>
            </div>
            <div className="rounded-xl bg-subtle p-3">
              <p className="text-[10px] uppercase tracking-wider text-foreground-dim">
                {t("modal.project.network")}
              </p>
              <p className="mt-1 text-[11px] font-bold text-accent-foreground">
                {t("modal.project.networkValue")}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-foreground-muted">{t("modal.project.progressLabel")}</span>
              <span className="font-bold text-up">{project.progress}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-track">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${project.bar}`}
                style={{ width: `${project.progress}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-foreground-dim">{t(project.noteKey)}</p>
          </div>

          <div className="mt-5 rounded-2xl border border-accent-foreground-2/20 bg-accent-foreground-2/5 p-4 text-xs leading-6 text-foreground-muted">
            <p className="flex items-center gap-2 font-bold text-accent-foreground-2">
              <Icon name="info" className="h-4 w-4" />
              {t("modal.project.statusTitle")}
            </p>
            <p className="mt-2">{t("modal.project.statusBody")}</p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link
              href="/launchpad"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-bold text-ink transition hover:brightness-105"
            >
              {t("modal.project.openConsole")}
              <Icon name="check" className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-full border border-line px-5 py-3 text-sm font-bold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
            >
              {t("modal.project.close")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}