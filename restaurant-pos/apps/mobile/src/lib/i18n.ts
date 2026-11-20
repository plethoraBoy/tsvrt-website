import type { Locale } from "@restaurant-pos/configuration";
import { en, ta } from "@restaurant-pos/shared";

type Dictionary = Record<string, unknown>;

const dictionaries: Record<Locale, Dictionary> = {
  en: en as unknown as Dictionary,
  ta: ta as unknown as Dictionary,
};

function lookup(dictionary: Dictionary, path: string): unknown {
  return path.split(".").reduce<unknown>((value, segment) => {
    if (typeof value === "object" && value !== null && segment in value) {
      return (value as Dictionary)[segment];
    }
    return undefined;
  }, dictionary);
}

/** Translate a shared locale key with an English fallback and simple `{token}` interpolation. */
export function translate(
  locale: Locale,
  path: string,
  params?: Record<string, string | number>,
): string {
  const value = lookup(dictionaries[locale], path) ?? lookup(dictionaries.en, path);
  let text = typeof value === "string" ? value : path;
  if (params) {
    for (const [key, replacement] of Object.entries(params)) {
      text = text.split(`{${key}}`).join(String(replacement));
    }
  }
  return text;
}

/** Canonical language names shown in the settings picker. */
export const LOCALE_DISPLAY_NAMES: Record<Locale, string> = {
  en: "English",
  ta: "Tamil",
};
