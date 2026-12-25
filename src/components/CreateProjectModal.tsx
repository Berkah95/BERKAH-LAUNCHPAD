"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSettings } from "@/lib/i18n";

const inputClass =
  "w-full rounded-xl border border-line bg-subtle px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-foreground-dim focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function CreateProjectModal({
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
  const { t } = useSettings();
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
      aria-label={t("modal.create.label")}
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="glass-strong w-full max-w-md rounded-t-3xl p-6 shadow-2xl sm:rounded-3xl sm:p-8">
        {preview ? (
          <>
            <div className="text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent text-ink">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7" aria-hidden="true">
                  <path d="m5 12 4.5 4.5L19 7" />
                </svg>
              </div>
              <h2 className="mt-4 text-2xl font-black text-foreground">{t("modal.create.previewTitle")}</h2>
              <p className="mt-2 text-sm leading-6 text-foreground-muted">
                {t("modal.create.previewBody", { name: preview.name, symbol: preview.symbol })}
              </p>
            </div>
            <div className="mt-6 rounded-2xl border border-line bg-subtle p-4 font-mono text-xs">
              <p className="text-foreground-faint">{t("modal.create.previewName")}</p>
              <p className="mt-1 font-bold text-foreground">{preview.name}</p>
              <p className="mt-3 text-foreground-faint">{t("modal.create.previewSymbol")}</p>
              <p className="mt-1 font-bold text-accent-foreground">{preview.symbol}</p>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link
                href="/launchpad"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-bold text-ink transition hover:brightness-105"
              >
                {t("modal.create.openConsole")}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                  <path d="M7 17 17 7M9 7h8v8" />
                </svg>
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-full border border-line px-5 py-3 text-sm font-bold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
              >
                {t("modal.create.close")}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-accent-foreground">
                  {t("modal.create.localPreview")}
                </p>
                <h2 className="mt-1 text-2xl font-black text-foreground">{t("modal.create.title")}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("modal.create.closeAria")}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <p className="mt-2 text-sm leading-6 text-foreground-muted">{t("modal.create.body")}</p>
            <form onSubmit={submit} className="mt-6">
              <label className="block text-sm font-semibold text-foreground">
                {t("modal.create.nameLabel")}
                <input
                  required
                  maxLength={40}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t("modal.create.namePlaceholder")}
                  className={`${inputClass} mt-2`}
                />
              </label>
              <label className="mt-4 block text-sm font-semibold text-foreground">
                {t("modal.create.symbolLabel")}
                <input
                  required
                  maxLength={10}
                  pattern="[A-Za-z0-9]+"
                  value={symbol}
                  onChange={(event) => setSymbol(event.target.value.toUpperCase())}
                  placeholder={t("modal.create.symbolPlaceholder")}
                  className={`${inputClass} mt-2 uppercase`}
                />
              </label>
              <button
                type="submit"
                className="mt-6 w-full rounded-full bg-accent px-6 py-3 text-sm font-black text-ink transition hover:brightness-105"
              >
                {t("modal.create.submit")}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}