"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "@restaurant-pos/ui";
import { cn } from "@/lib/cn";
import { THEME_MODES, useThemeModeAuthority, type Theme } from "@/store/themeStore";

export default function ThemeSwitcher({ className = "control-input w-full min-w-0 sm:w-44" }: { className?: string }) {
  const t = useTranslations("appearance");
  const { preference, setPreference } = useThemeModeAuthority();

  return (
    <Dropdown
      placement="bottom-end"
      selectionMode="single"
      selectedKeys={new Set([preference])}
      onSelectionChange={(keys) => {
        const next = Array.from(keys)[0];
        if (next) setPreference(next as Theme);
      }}
    >
      <DropdownTrigger
        aria-label={`${t("label")}: ${t(preference)}`}
        className={cn("inline-flex w-full min-w-0 items-center justify-between gap-2 sm:w-44", className)}
      >
        <span className="min-w-0 truncate">{t(preference)}</span>
        <ChevronDown size={14} aria-hidden className="shrink-0" />
      </DropdownTrigger>
      <DropdownContent label={t("label")}>
        {THEME_MODES.map((mode) => (
          <DropdownItem key={mode} id={mode}>
            {t(mode)}
          </DropdownItem>
        ))}
      </DropdownContent>
    </Dropdown>
  );
}
