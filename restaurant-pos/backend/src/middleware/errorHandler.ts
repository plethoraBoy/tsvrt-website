import type { Request, Response, NextFunction } from "express";
import {
  codeForStatus,
  resolveRequestLocale,
  translate,
  type Locale,
  type LocaleRequest,
} from "../nest/common/i18n.js";

const CATALOG_KEY = /^(api|validation|receipt|reports|hardware|desktop)\.[A-Za-z0-9_.-]+$/u;

function localizedDetail(locale: Locale, code: ReturnType<typeof codeForStatus>, detail: unknown): string {
  const text = typeof detail === "string" ? detail : "";
  if (CATALOG_KEY.test(text)) {
    const translated = translate(locale, text);
    if (translated !== text) return translated;
  }
  return translate(locale, `api.errors.${code}`);
}

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  console.error(err);
  const status = typeof err?.status === "number" && err.status >= 400 && err.status < 600 ? err.status : 500;
  const code = codeForStatus(status);
  const locale = resolveRequestLocale(req as unknown as LocaleRequest);
  res.status(status).json({ code, message: localizedDetail(locale, code, err?.message) });
}
