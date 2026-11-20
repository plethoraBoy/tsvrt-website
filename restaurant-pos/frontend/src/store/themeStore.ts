import { create } from "zustand";

export type Theme = "modern" | "tamil-heritage" | "vintage" | "classic" | "dark" | "light";

interface ThemeState { theme: Theme; setTheme: (t: Theme) => void; }

export const useThemeStore = create<ThemeState>((set) => ({
  theme: (localStorage.getItem("theme") as Theme) || "modern",
  setTheme: (t) => { localStorage.setItem("theme", t); document.documentElement.dataset.theme = t; set({ theme: t }); },
}));