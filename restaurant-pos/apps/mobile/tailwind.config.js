// NativeWind build-time tokens. Values mirror RESTAURANT_PALETTE.light from
// @restaurant-pos/configuration; runtime light/dark switching is handled by
// src/lib/theme.ts. Keep the two in sync when changing the palette.
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        background: "#f8fafc",
        foreground: "#0f172a",
        card: "#ffffff",
        "card-foreground": "#0f172a",
        primary: "#4f46e5",
        "primary-foreground": "#ffffff",
        "primary-light": "#eef2ff",
        secondary: "#f1f5f9",
        muted: "#f1f5f9",
        "muted-foreground": "#475569",
        subtle: "#94a3b8",
        accent: "#eef2ff",
        destructive: "#dc2626",
        border: "#e2e8f0",
        input: "#e2e8f0",
        ring: "#4f46e5",
        success: "#16a34a",
        warning: "#d97706",
        info: "#2563eb",
        // Static brand aliases retained for older screens.
        charcoal: "#111827",
        forest: "#1e293b",
        "forest-deep": "#111827",
        ivory: "#ffffff",
        sand: "#f1f5f9",
        terracotta: "#dc2626",
        gold: "#d97706",
      },
      borderRadius: {
        sm: "8px",
        md: "10px",
        lg: "14px",
        xl: "16px",
      },
      spacing: {
        page: "16px",
        panel: "12px",
        card: "14px",
      },
    },
  },
  plugins: [],
};
