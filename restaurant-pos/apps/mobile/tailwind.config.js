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
        background: "#f6f2e9",
        foreground: "#1f2924",
        card: "#fffdf8",
        "card-foreground": "#1f2924",
        primary: "#1f4d3d",
        "primary-foreground": "#fff9ee",
        secondary: "#e2dbce",
        muted: "#f1ece1",
        "muted-foreground": "#6c756c",
        accent: "#c26a45",
        destructive: "#b4463a",
        border: "#e2dbce",
        input: "#e2dbce",
        ring: "#1f4d3d",
        success: "#2f8f6b",
        warning: "#c98525",
        info: "#3c6e72",
        // Static restaurant brand accents.
        charcoal: "#1f2924",
        forest: "#1f4d3d",
        "forest-deep": "#14362b",
        ivory: "#f6f2e9",
        sand: "#e2dbce",
        terracotta: "#c26a45",
        gold: "#b78d36",
      },
      borderRadius: {
        sm: "8px",
        md: "12px",
        lg: "16px",
        xl: "22px",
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
