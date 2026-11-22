import { formatCurrency, formatDateTime, formatNumber, type Locale } from "@restaurant-pos/shared";
import { useLocaleStore } from "../store/localeStore";

/** Convert integer paise to the shared currency formatter's major-unit input. */
export function formatMoneyMinor(amountMinor: number, locale: Locale): string {
  return formatCurrency((Number.isFinite(amountMinor) ? amountMinor : 0) / 100, locale);
}

export function formatCount(value: number, locale: Locale): string {
  return formatNumber(value, locale);
}

export function formatDate(
  value: string | number | Date,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions,
): string {
  return formatDateTime(value, locale, options);
}

/** Locale-bound formatters for components; all formatting comes from shared helpers. */
export function useFormatters() {
  const locale = useLocaleStore((state) => state.locale);
  return {
    locale,
    money: (amountMinor: number) => formatMoneyMinor(amountMinor, locale),
    currency: (value: number) => formatCurrency(value, locale),
    number: (value: number) => formatCount(value, locale),
    dateTime: (value: string | number | Date, options?: Intl.DateTimeFormatOptions) =>
      formatDate(value, locale, options),
  };
}
