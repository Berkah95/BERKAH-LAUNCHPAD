"use client";

import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/BrandMark";
import BrandLink from "@/components/BrandLink";
import { LanguageSwitcher, ThemeToggle } from "@/components/Controls";
import { useSettings } from "@/lib/i18n";

const short = (value: string) =>
  value.length > 12 ? `${value.slice(0, 6)}...${value.slice(-4)}` : value;

function Icon({ name, className = "h-5 w-5" }: { name: "menu" | "close"; className?: string }) {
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
      {name === "menu" ? <path d="M4 7h16M4 12h16M4 17h16" /> : <path d="m6 6 12 12M18 6 6 18" />}
    </svg>
  );
}

type NavLink = { href: string; key: "nav.projects" | "nav.how" | "nav.launchpadDex" | "nav.about" };

export default function LandingHeader({
  account,
  onConnect,
  onDisconnect,
}: {
  account: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const { t } = useSettings();
  const [menuOpen, setMenuOpen] = useState(false);

  const links: NavLink[] = [
    { href: "#proyek", key: "nav.projects" },
    { href: "#cara-kerja", key: "nav.how" },
    { href: "#dex-launchpad", key: "nav.launchpadDex" },
    { href: "#tentang", key: "nav.about" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-[var(--color-header)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-6">
        <BrandLink
          href="/"
          ariaLabel={t("common.home")}
          className="flex items-center gap-2.5 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          <BrandMark className="h-9 w-9 drop-shadow-[0_0_18px_rgba(52,211,153,0.35)]" />
          <span className="hidden text-lg font-black tracking-tight text-foreground min-[380px]:inline">
            BERKAH<span className="text-accent">.</span>
          </span>
        </BrandLink>

        <nav className="hidden items-center gap-7 text-sm text-foreground-muted md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="transition hover:text-accent-foreground"
            >
              {t(link.key)}
            </a>
          ))}
          <Link href="/launchpad" className="transition hover:text-accent-foreground">
            {t("nav.console")}
          </Link>
          <Link href="/launchpad/portfolio" className="transition hover:text-accent-foreground">
            {t("nav.portfolio")}
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
          <button
            type="button"
            onClick={account ? onDisconnect : onConnect}
            className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-2 text-xs font-bold text-accent-foreground transition hover:border-accent hover:bg-accent/20 sm:px-4 sm:text-sm"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                account ? "bg-accent" : "bg-foreground-dim"
              }`}
            />
            <span className="hidden min-[380px]:inline sm:hidden">
              {account ? short(account).slice(0, 8) : t("common.wallet")}
            </span>
            <span className="hidden sm:inline">
              {account
                ? `${t("common.disconnect")} · ${short(account)}`
                : t("common.connect")}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? t("nav.menu.close") : t("nav.menu.open")}
            className="grid h-10 w-10 place-items-center rounded-full border border-line text-foreground-muted transition hover:border-accent/50 hover:text-accent-foreground md:hidden"
          >
            <Icon name={menuOpen ? "close" : "menu"} className="h-5 w-5" />
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-line bg-[var(--color-panel-solid)] px-5 py-4 backdrop-blur-xl md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 text-sm">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-3 text-foreground-muted transition hover:bg-panel hover:text-accent-foreground"
              >
                {t(link.key)}
              </a>
            ))}
            <Link
              href="/launchpad"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-3 py-3 font-bold text-accent-foreground transition hover:bg-panel"
            >
              {t("nav.console")}
            </Link>
            <Link
              href="/launchpad/portfolio"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-3 py-3 font-bold text-accent-foreground transition hover:bg-panel"
            >
              {t("nav.portfolio")}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}