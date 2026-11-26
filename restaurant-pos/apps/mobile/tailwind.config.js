// NativeWind build-time tokens for the Skyview POS design system.
// Runtime light/dark values are supplied by src/providers/ThemeProvider.tsx;
// the shared preset from @restaurant-pos/configuration owns the common token
// vocabulary so web and mobile stay in sync. Only tokens the preset does not
// expose (native-specific aliases and legacy utility names) are kept here.
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  presets: [
    require("nativewind/preset"),
    require("../../packages/configuration/src/tailwind-preset.ts"),
  ],
  theme: {
    extend: {
      colors: {
        // Kebab-case aliases used by older NativeWind class names.
        "card-foreground": "#0f172a",
        "primary-foreground": "#ffffff",
        "muted-foreground": "#475569",
        "primary-hover": "#1d4ed8",
        "primary-light": "#eff6ff",
        surface: "#f1f5f9",
        danger: "#b91c1c",
        charcoal: "#111827",
        forest: "#1e293b",
        "forest-deep": "#111827",
        ivory: "#ffffff",
      },
      spacing: {
        page: "16px",
        "page-sm": "12px",
        panel: "16px",
        card: "16px",
        field: "12px",
        section: "20px",
      },
      fontSize: {
        label: "13px",
        "card-title": "15px",
        "section-title": "17px",
        "page-title": "22px",
      },
      borderRadius: {
        none: "0px",
        "2xl": "16px",
      },
      borderWidth: {
        strong: "1.5px",
      },
      opacity: {
        disabled: "0.5",
      },
    },
  },
  plugins: [],
};
