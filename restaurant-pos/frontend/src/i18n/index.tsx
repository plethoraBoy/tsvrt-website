import { LOCALE_COOKIE, LOCALE_STORAGE_KEY, MESSAGES, resolveLocale } from "@restaurant-pos/shared";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

function readInitialLocale() {
  if (typeof window === "undefined") return "en";
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (stored) return resolveLocale(stored);
    const cookie = document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${LOCALE_COOKIE}=`))
      ?.slice(LOCALE_COOKIE.length + 1);
    if (cookie) return resolveLocale(cookie);
    return resolveLocale(navigator.language);
  } catch {
    return "en";
  }
}

// The shared catalog is the only source of UI strings. i18next is kept only as
// a thin React binding; its resources are generated from MESSAGES at startup.
void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: MESSAGES.en },
    ta: { translation: MESSAGES.ta },
  },
  lng: readInitialLocale(),
  fallbackLng: "en",
  interpolation: { escapeValue: false, prefix: "{", suffix: "}" },
});

export default i18n;
