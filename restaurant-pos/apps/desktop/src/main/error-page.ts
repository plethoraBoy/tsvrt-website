import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { en, ta } from "@restaurant-pos/shared";

export type ErrorPageLocale = "en" | "ta";

export function resolveErrorPageLocale(value: string | undefined): ErrorPageLocale {
  return value?.toLowerCase().startsWith("ta") ? "ta" : "en";
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Builds the offline shell error page from the structured locale catalogs. */
export function buildErrorHtml(locale: ErrorPageLocale, devUrl: string): string {
  const messages = locale === "ta" ? ta : en;
  const title = escapeHtml(messages.desktop.error.title);
  const message = escapeHtml(messages.desktop.error.message.replace("{url}", devUrl));
  const hint = escapeHtml(messages.desktop.error.hint);
  const product = escapeHtml(messages.desktop.title);

  return `<!doctype html>
<html lang="${escapeHtml(locale)}">
  <head>
    <meta charset="utf-8" />
    <title>${product}</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #111827; color: #f9fafb; display: grid; place-items: center; height: 100vh; margin: 0; }
      main { max-width: 640px; padding: 32px; border: 1px solid #374151; border-radius: 12px; }
      code { display: block; margin-top: 16px; color: #fca5a5; white-space: pre-wrap; }
    </style>
  </head>
  <body>
    <main>
      <h1>${title}</h1>
      <p>${message}</p>
      <code aria-label="${hint}">${escapeHtml(devUrl)}</code>
    </main>
  </body>
</html>
`;
}

/** Writes a localized error page into a writable directory and returns its path. */
export function writeErrorPage(directory: string, locale: ErrorPageLocale, devUrl: string): string {
  mkdirSync(directory, { recursive: true });
  const filePath = path.join(directory, `error-${locale}.html`);
  writeFileSync(filePath, buildErrorHtml(locale, devUrl), "utf8");
  return filePath;
}
