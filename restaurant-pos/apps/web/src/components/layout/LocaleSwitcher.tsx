"use client";

import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
} from "@restaurant-pos/ui";
import { ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { applyWebLocale } from "@/lib/locale";

export default function LocaleSwitcher({ className = "control-input w-full min-w-0 sm:w-44" }: { className?: string }) {
  const locale = useLocale();
  const t = useTranslations("languages");

  return (
    <Dropdown
      placement="bottom-end"
      selectionMode="single"
      selectedKeys={new Set([locale])}
      onSelectionChange={(keys) => {
        const selected = Array.from(keys)[0];
        if (selected && String(selected) !== locale) applyWebLocale(String(selected));
      }}
    >
      <DropdownTrigger
        aria-label={`${t("label")}: ${t(locale)}`}
        className={cn("inline-flex w-full min-w-0 items-center justify-between gap-2 sm:w-44", className)}
      >
        <span className="min-w-0 truncate">{t(locale)}</span>
        <ChevronDown size={14} aria-hidden className="shrink-0" />
      </DropdownTrigger>
      <DropdownContent label={t("label")}>
        {routing.locales.map((option) => (
          <DropdownItem key={option} id={option}>
            {t(option)}
          </DropdownItem>
        ))}
      </DropdownContent>
    </Dropdown>
  );
}
