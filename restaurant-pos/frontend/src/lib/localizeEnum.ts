type Translator = (key: string) => string;

/** Translate a backend enum value, leaving unknown/business values untouched. */
export function localizeEnum(t: Translator, prefix: string, value: unknown): string {
  if (typeof value !== "string" || value.length === 0) return String(value ?? "");
  // Catalogs mix uppercase backend enums (orders.statuses.PENDING) with
  // lowercase kitchen statuses (kitchen.status.ready); try both spellings.
  for (const key of [`${prefix}.${value}`, `${prefix}.${value.toLowerCase()}`]) {
    const translated = t(key);
    if (translated !== key) return translated;
  }
  return value;
}
