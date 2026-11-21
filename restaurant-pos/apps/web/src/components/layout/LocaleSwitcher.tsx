"use client";

import { ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
} from "@restaurant-pos/ui";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/cn";

export default function LocaleSwitcher({ className = "control-input" }: { className?: string }) {
  const locale = useLocale();
  const t = useTranslations("languages");
  const pathname = usePathname();
  const router = useRouter();

  return (
    <Dropdown
      placement="bottom-end"
      selectionMode="single"
      selectedKeys={new Set([locale])}
      onSelectionChange={(keys) => {
        const next = Array.from(keys)[0];
        if (next) router.replace(pathname, { locale: next as (typeof routing.locales)[number] });
      }}
    >
      <DropdownTrigger
        aria-label={t("label")}
        className={cn("inline-flex items-center justify-between gap-2", className)}
      >
        <span>{t(locale)}</span>
        <ChevronDown size={14} aria-hidden />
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
