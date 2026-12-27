"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import BrandMark from "@/components/BrandMark";
import BrandLink from "@/components/BrandLink";
import { LanguageSwitcher, ThemeToggle } from "@/components/Controls";
import { useSettings } from "@/lib/i18n";

const short = (value: string) =>
  value.length > 12 ? `${value.slice(0, 6)}...${value.slice(-4)}` : value;

const NAV = [
  { href: "/launchpad", key: "nav.create" as const },
  { href: "/launchpad/tokens", key: "nav.tokens" as const },
  { href: "/launchpad/onchain", key: "nav.onchain" as const },
  { href: "/launchpad/portfolio", key: "nav.portfolio" as const },
];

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
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || (href !== "/launchpad" && pathname.startsWith(`${href}/`));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-[var(--color-header)] backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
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

        <nav className="-mb-px flex gap-1 overflow-x-auto" aria-label="Main">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-bold transition ${
                  active
                    ? "border-accent text-accent-foreground"
                    : "border-transparent text-foreground-muted hover:border-accent/40 hover:text-accent-foreground"
                }`}
              >
                {t(item.key)}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}