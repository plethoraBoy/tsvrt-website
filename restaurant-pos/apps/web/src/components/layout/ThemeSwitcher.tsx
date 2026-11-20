"use client";

import { useTranslations } from "next-intl";
import { THEME_MODES, useThemeStore, type Theme } from "@/store/themeStore";

export default function ThemeSwitcher({ className = "" }: { className?: string }) {
  const t = useTranslations("appearance");
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  return (
    <select
      aria-label={t("light")}
      className={className || "control-input"}
      value={theme}
      onChange={(event) => setTheme(event.target.value as Theme)}
    >
      {THEME_MODES.map((mode) => (
        <option key={mode} value={mode}>
          {t(mode)}
        </option>
      ))}
    </select>
  );
}
