"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LANGUAGES, useSettings } from "@/lib/i18n";

function Icon({
  children,
  className = "h-4 w-4",
}: {
  children: ReactNode;
  className?: string;
}) {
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
      {children}
    </svg>
  );
}

const Globe = () => (
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3Z" />
  </>
);

const Sun = () => (
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </>
);

const Moon = () => <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />;

const Check = () => <path d="m5 12 4.5 4.5L19 7" />;

const controlClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-line bg-panel text-muted transition hover:border-accent/50 hover:text-accent-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useSettings();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = LANGUAGES.find((item) => item.code === language) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t("a11y.language")}: ${current.label}`}
        data-testid="language-switcher"
        className={`${controlClass} px-2.5 text-[11px] font-bold`}
      >
        <Icon>
          <Globe />
        </Icon>
        <span className="hidden sm:inline">{current.code.toUpperCase()}</span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t("a11y.language")}
          className="absolute left-1/2 z-[70] mt-2 w-52 -translate-x-1/2 rounded-2xl border border-line bg-panel-solid p-1.5 shadow-2xl"
        >
          {LANGUAGES.map((item) => {
            const selected = item.code === language;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  setLanguage(item.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                  selected
                    ? "bg-accent/15 text-accent-text"
                    : "text-muted hover:bg-panel hover:text-text"
                }`}
              >
                <span>{item.label}</span>
                {selected && (
                  <Icon className="h-4 w-4 shrink-0">
                    <Check />
                  </Icon>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme, t } = useSettings();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        isDark ? t("a11y.theme.light") : t("a11y.theme.dark")
      }
      title={isDark ? t("a11y.theme.light") : t("a11y.theme.dark")}
      data-testid="theme-toggle"
      className={`${controlClass} px-2.5`}
    >
      <Icon>{isDark ? <Sun /> : <Moon />}</Icon>
    </button>
  );
}