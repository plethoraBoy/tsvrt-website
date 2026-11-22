import { LOCALE_COOKIE, LOCALE_STORAGE_KEY, resolveLocale, type Locale } from "@restaurant-pos/shared";
import { create } from "zustand";
import i18n from "../i18n";

interface State {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  return document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

function readStoredLocale(): Locale {
  if (typeof window === "undefined") return "en";
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY) ?? readCookie(LOCALE_COOKIE);
    return resolveLocale(stored ?? navigator.language);
  } catch {
    return "en";
  }
}

/** Persist synchronously so a reload or an offline session keeps the choice. */
function applyLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Storage can be unavailable (private browsing); keep the in-memory value.
  }
  try {
    document.cookie = `${LOCALE_COOKIE}=${locale};path=/;max-age=31536000;SameSite=Lax`;
  } catch {
    // Cookies can be blocked; pos.locale remains the source of truth here.
  }
  if (typeof document !== "undefined") document.documentElement.lang = locale;
  void i18n.changeLanguage(locale);
}

export const useLocaleStore = create<State>((set) => ({
  locale: readStoredLocale(),
  setLocale: (locale) => {
    applyLocale(locale);
    set({ locale });
  },
}));

// Keep the document language and i18next in sync after a reload.
applyLocale(useLocaleStore.getState().locale);
