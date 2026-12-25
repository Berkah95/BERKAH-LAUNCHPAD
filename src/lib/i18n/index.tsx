"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { en } from "./messages/en";
import { id } from "./messages/id";
import { ko } from "./messages/ko";
import { zh } from "./messages/zh";

export type Language = "en" | "id" | "ko" | "zh";
export type Theme = "dark" | "light";
export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;

export const LANGUAGES: { code: Language; label: string }[] = [
  { code: "en", label: "English" },
  { code: "id", label: "Bahasa Indonesia" },
  { code: "ko", label: "한국어" },
  { code: "zh", label: "中文" },
];

const MESSAGES: Record<Language, Messages> = { en, id, ko, zh };

const LANGUAGE_KEY = "berkah-launchpad:language";
const THEME_KEY = "berkah-launchpad:theme";
const SETTINGS_EVENT = "berkah-launchpad:settings";

type SettingsContextValue = {
  language: Language;
  theme: Theme;
  setLanguage: (language: Language) => void;
  toggleTheme: () => void;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

function isLanguage(value: string | null): value is Language {
  return value === "en" || value === "id" || value === "ko" || value === "zh";
}

function readLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_KEY);
    return isLanguage(stored) ? stored : "en";
  } catch {
    return "en";
  }
}

function readTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    return stored === "light" || stored === "dark" ? stored : "dark";
  } catch {
    return "dark";
  }
}

const languageStore = {
  subscribe(callback: () => void) {
    window.addEventListener(SETTINGS_EVENT, callback);
    window.addEventListener("storage", callback);
    return () => {
      window.removeEventListener(SETTINGS_EVENT, callback);
      window.removeEventListener("storage", callback);
    };
  },
  getSnapshot: readLanguage,
  getServerSnapshot: (): Language => "en",
};

const themeStore = {
  subscribe(callback: () => void) {
    window.addEventListener(SETTINGS_EVENT, callback);
    window.addEventListener("storage", callback);
    return () => {
      window.removeEventListener(SETTINGS_EVENT, callback);
      window.removeEventListener("storage", callback);
    };
  },
  getSnapshot: readTheme,
  getServerSnapshot: (): Theme => "dark",
};

function translate(
  messages: Messages,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  let value = messages[key];
  if (!params) return value;
  for (const [name, replacement] of Object.entries(params)) {
    value = value.split(`{{${name}}}`).join(String(replacement));
    value = value.split(`{${name}}`).join(String(replacement));
  }
  return value;
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("light", theme === "light");
  root.style.colorScheme = theme;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore(
    languageStore.subscribe,
    languageStore.getSnapshot,
    languageStore.getServerSnapshot,
  );
  const theme = useSyncExternalStore(
    themeStore.subscribe,
    themeStore.getSnapshot,
    themeStore.getServerSnapshot,
  );

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-CN" : language;
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    try {
      window.localStorage.setItem(LANGUAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode); the change still applies.
    }
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = readTheme() === "dark" ? "light" : "dark";
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore storage failures; the theme still applies for this session.
    }
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      language,
      theme,
      setLanguage,
      toggleTheme,
      t: (key, params) => translate(MESSAGES[language], key, params),
    }),
    [language, theme, setLanguage, toggleTheme],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings must be used within SettingsProvider");
  return context;
}