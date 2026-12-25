"use client";

import BrandMark from "@/components/BrandMark";
import BrandLink from "@/components/BrandLink";
import { LanguageSwitcher, ThemeToggle } from "@/components/Controls";
import { useSettings } from "@/lib/i18n";

const short = (value: string) =>
  value.length > 12 ? `${value.slice(0, 6)}...${value.slice(-4)}` : value;

export default function ConsoleHeader({
  account,
  onConnect,
  onDisconnect,
}: {
  account: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const { t } = useSettings();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-[var(--color-header)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div>
          <div className="flex items-center gap-2.5">
            <BrandLink
              href="/"
              ariaLabel={t("common.home")}
              className="rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              <BrandMark className="h-8 w-8" />
            </BrandLink>
            <p className="text-xs font-bold tracking-[0.25em] text-accent-foreground">
              {t("console.brand")}
            </p>
          </div>
          <h1 className="mt-1 text-2xl font-black text-foreground">{t("console.title")}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full border border-accent/30 px-3 py-1.5 text-xs text-accent-foreground">
            {t("console.network")}
          </span>
          <LanguageSwitcher />
          <ThemeToggle />
          {account ? (
            <button
              type="button"
              onClick={onDisconnect}
              className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground"
            >
              {short(account)} · {t("common.disconnect")}
            </button>
          ) : (
            <button
              type="button"
              onClick={onConnect}
              className="rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-ink transition hover:brightness-105"
            >
              {t("common.connect")}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}