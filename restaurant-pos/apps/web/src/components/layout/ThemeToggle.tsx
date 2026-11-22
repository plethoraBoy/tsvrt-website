"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { useThemeStore, type Theme } from "@/store/themeStore";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribeToSystemTheme(listener: () => void) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "light";
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

/** Compact, always-visible light/dark switch. System preference is resolved first. */
export default function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("appearance");
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const systemTheme = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemTheme,
    () => "light" as const,
  );
  const resolved: "light" | "dark" = theme === "system" ? systemTheme : theme;

  const toggle = () => {
    const next: Theme = resolved === "dark" ? "light" : "dark";
    setTheme(next);
  };

  const label = resolved === "dark" ? t("light") : t("dark");

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      aria-pressed={resolved === "dark"}
      title={label}
      className={cn(
        "control-input inline-flex size-11 shrink-0 items-center justify-center p-0",
        className,
      )}
    >
      {resolved === "dark" ? <Sun size={17} aria-hidden /> : <Moon size={17} aria-hidden />}
    </button>
  );
}
