// NativeWind 4.2.7 / Tailwind CSS v3 design-system configuration.
// Follows the stable v4 Expo setup: nativewind/preset + global.css + Babel
// preset + withNativeWind(config, { input }). Dynamic light/dark values are
// supplied at runtime by `vars()` (see src/theme/vars.ts); every colour below
// resolves through a CSS variable with a concrete light fallback.
/** @type {import('tailwindcss').Config} */

// Optional native container queries. The plugin is not a NativeWind peer dep,
// so the config stays loadable when it is absent; breakpoint-based responsive
// utilities work in either case.
let containerQueries = null;
try {
  containerQueries = require("@tailwindcss/container-queries");
} catch {
  containerQueries = null;
}

/** @type {(helpers: { addBase: (styles: Record<string, unknown>) => void }) => void} */
const cssVariables = ({ addBase }) => {
  addBase({
    ":root": {
      "--background": "#f8fafc",
      "--foreground": "#0f172a",
      "--surface": "#ffffff",
      "--card": "#ffffff",
      "--card-foreground": "#0f172a",
      "--primary": "#2563eb",
      "--primary-foreground": "#ffffff",
      "--primary-hover": "#1d4ed8",
      "--secondary": "#f1f5f9",
      "--muted": "#f1f5f9",
      "--muted-foreground": "#475569",
      "--border": "#e2e8f0",
      "--input": "#e2e8f0",
      "--ring": "#2563eb",
      "--success": "#15803d",
      "--warning": "#b45309",
      "--danger": "#b91c1c",
      "--destructive": "#b91c1c",
      "--info": "#0369a1",
      "--radius-sm": "8px",
      "--radius-md": "12px",
      "--radius-lg": "16px",
      "--radius-xl": "24px",
      "--shadow-sm": "0 1px 2px rgba(15, 23, 42, 0.06)",
      "--shadow-md": "0 4px 12px rgba(15, 23, 42, 0.10)",
      "--shadow-lg": "0 12px 32px rgba(15, 23, 42, 0.14)",
    },
    ".dark": {
      "--background": "#0f172a",
      "--foreground": "#f8fafc",
      "--surface": "#111827",
      "--card": "#111827",
      "--card-foreground": "#f8fafc",
      "--primary": "#60a5fa",
      "--primary-foreground": "#0f172a",
      "--primary-hover": "#93c5fd",
      "--secondary": "#1e293b",
      "--muted": "#1e293b",
      "--muted-foreground": "#94a3b8",
      "--border": "#334155",
      "--input": "#334155",
      "--ring": "#60a5fa",
      "--success": "#86efac",
      "--warning": "#fcd34d",
      "--danger": "#fca5a5",
      "--destructive": "#fca5a5",
      "--info": "#93c5fd",
    },
  });
};

module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  presets: [
    require("nativewind/preset"),
    // Short build paths copy apps/mobile without workspace symlinks; resolve
    // the shared preset by relative path (same fix as the earlier APK build).
    require("../../packages/configuration/src/tailwind-preset.ts"),
  ],
  theme: {
    extend: {
      screens: {
        // Phone is the default; tablet/desktop use NativeWind media queries.
        sm: "640px",
        md: "768px",
        tablet: "768px",
        lg: "1024px",
        xl: "1280px",
      },
      colors: {
        // Semantic vocabulary shared with web + the runtime token variables.
        background: "var(--background, #f8fafc)",
        foreground: "var(--foreground, #0f172a)",
        surface: "var(--surface, #ffffff)",
        primary: "var(--primary, #2563eb)",
        "primary-foreground": "var(--primary-foreground, #ffffff)",
        "primary-hover": "var(--primary-hover, #1d4ed8)",
        "primary-light": "var(--primary-light, #eff6ff)",
        border: "var(--border, #e2e8f0)",
        muted: "var(--muted, #f1f5f9)",
        "muted-foreground": "var(--muted-foreground, #475569)",
        success: "var(--success, #15803d)",
        warning: "var(--warning, #b45309)",
        danger: "var(--danger, #b91c1c)",
        destructive: "var(--destructive, #b91c1c)",
        info: "var(--info, #0369a1)",
        input: "var(--input, #e2e8f0)",
        ring: "var(--ring, #2563eb)",
        card: "var(--card, #ffffff)",
        "card-foreground": "var(--card-foreground, #0f172a)",
        // Legacy aliases still used by existing screens.
        charcoal: "#111827",
        forest: "#1e293b",
        "forest-deep": "#111827",
        ivory: "#ffffff",
        gold: "#d97706",
        sand: "#f1f5f9",
        terracotta: "#dc2626",
      },
      // 8pt spacing scale (4px half-steps for optical alignment).
      spacing: {
        1: "4px",
        2: "8px",
        3: "12px",
        4: "16px",
        5: "20px",
        6: "24px",
        8: "32px",
        10: "40px",
        12: "48px",
        16: "64px",
        page: "16px",
        "page-sm": "12px",
        panel: "16px",
        card: "16px",
        field: "12px",
        section: "20px",
      },
      fontSize: {
        micro: ["11px", { lineHeight: "16px" }],
        caption: ["12px", { lineHeight: "16px" }],
        label: ["13px", { lineHeight: "18px" }],
        body: ["14px", { lineHeight: "20px" }],
        base: ["14px", { lineHeight: "20px" }],
        "card-title": ["15px", { lineHeight: "22px" }],
        title: ["17px", { lineHeight: "24px" }],
        "section-title": ["20px", { lineHeight: "28px" }],
        "page-title": ["22px", { lineHeight: "28px" }],
        display: ["28px", { lineHeight: "34px" }],
        // Prices always use `tabular-nums` in components (see type scale).
        price: ["20px", { lineHeight: "26px" }],
        "price-lg": ["32px", { lineHeight: "38px" }],
      },
      borderRadius: {
        xs: "4px",
        sm: "8px",
        md: "12px",
        lg: "16px",
        xl: "24px",
        "2xl": "28px",
      },
      borderWidth: {
        strong: "1.5px",
      },
      boxShadow: {
        sm: "0 1px 2px rgba(15, 23, 42, 0.06)",
        md: "0 4px 12px rgba(15, 23, 42, 0.10)",
        lg: "0 12px 32px rgba(15, 23, 42, 0.14)",
      },
      minHeight: {
        touch: "48px",
        hit: "48px",
      },
      minWidth: {
        touch: "48px",
        hit: "48px",
      },
      opacity: {
        disabled: "0.5",
      },
      transitionDuration: {
        press: "90ms",
        release: "160ms",
      },
    },
  },
  plugins: [
    ...(containerQueries ? [containerQueries] : []),
    cssVariables,
  ],
};
