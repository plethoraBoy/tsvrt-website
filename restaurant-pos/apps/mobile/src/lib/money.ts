import type { Locale } from "@restaurant-pos/configuration";
import type { MoneyMinor } from "@restaurant-pos/types";

const formatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(minor: MoneyMinor | undefined | null, locale: Locale = "en"): string {
  const value = (minor ?? 0) / 100;
  const tag = locale === "ta" ? "ta-IN" : "en-IN";
  let formatter = formatters.get(tag);
  if (!formatter) {
    formatter = new Intl.NumberFormat(tag, { style: "currency", currency: "INR" });
    formatters.set(tag, formatter);
  }
  return formatter.format(value);
}

export function formatQuantity(value: number): string {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);
}
