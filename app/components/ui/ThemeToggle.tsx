"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "../providers/ThemeProvider";
import { cn } from "@/utils/utils";

type ThemeToggleProps = {
  className?: string;
  variant?: "default" | "over-hero";
};

export function ThemeToggle({ className, variant = "default" }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
      }
      title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className={cn(
        "flex h-11 w-11 items-center justify-center transition-colors duration-500",
        variant === "over-hero"
          ? "text-white/70 hover:text-white"
          : "text-muted hover:text-ink",
        className,
      )}
    >
      <Sun className="hidden h-[18px] w-[18px] dark:block" aria-hidden="true" />
      <Moon className="block h-[18px] w-[18px] dark:hidden" aria-hidden="true" />
    </button>
  );
}
