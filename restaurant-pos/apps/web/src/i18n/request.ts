import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { en, ta } from "@restaurant-pos/shared";
import { routing } from "./routing";

const messages = { en, ta };

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = await requestLocale;

  if (!locale || !hasLocale(routing.locales, locale)) {
    notFound();
  }

  return {
    locale,
    messages: messages[locale],
  };
});
