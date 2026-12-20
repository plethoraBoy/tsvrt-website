/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        inter: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "Cambria", "serif"],
        signature: ["var(--font-display)", "Georgia", "Cambria", "serif"],
        serif: ["var(--font-display)", "Georgia", "Cambria", "serif"],
      },
      colors: {
        // New semantic palette. Values live in globals.css as RGB triplets.
        canvas: "rgb(var(--canvas) / <alpha-value>)",
        canvas2: "rgb(var(--canvas-2) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        surface2: "rgb(var(--surface-2) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        inksoft: "rgb(var(--ink-soft) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        onbrass: "rgb(var(--on-brass) / <alpha-value>)",
        brass: {
          DEFAULT: "rgb(var(--brass) / <alpha-value>)",
          bright: "rgb(var(--brass-bright) / <alpha-value>)",
          soft: "rgb(var(--brass-soft) / <alpha-value>)",
          // Text/focus variants: AA-safe on light canvas, same as brass on dark.
          ink: "rgb(var(--brass-ink) / <alpha-value>)",
          deep: "rgb(var(--brass-deep) / <alpha-value>)",
        },
        luxury: {
          DEFAULT: "rgb(var(--luxury-gold) / <alpha-value>)",
          bright: "rgb(var(--luxury-gold-bright) / <alpha-value>)",
          deep: "rgb(var(--luxury-gold-deep) / <alpha-value>)",
          soft: "rgb(var(--luxury-gold-soft) / <alpha-value>)",
        },
        // Anime twilight sky palette. Values live in globals.css.
        sunset: "rgb(var(--sunset) / <alpha-value>)",
        sakura: "rgb(var(--sakura) / <alpha-value>)",
        lavender: "rgb(var(--lavender) / <alpha-value>)",
        turquoise: "rgb(var(--turquoise) / <alpha-value>)",
        midnight: "rgb(var(--midnight) / <alpha-value>)",

        // Legacy tokens kept for shadcn-style primitives.
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        mutedLegacy: {
          DEFAULT: "hsl(var(--muted-legacy))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "4xl": "2rem",
        "5xl": "2.75rem",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
        "marquee-vertical": {
          from: { transform: "translateY(0)" },
          to: { transform: "translateY(-50%)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        equalizer: {
          "0%, 100%": { transform: "scaleY(0.35)" },
          "50%": { transform: "scaleY(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "spin-slow": {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        marquee: "marquee var(--duration, 32s) linear infinite",
        "marquee-vertical": "marquee-vertical var(--duration, 32s) linear infinite",
        float: "float 6s ease-in-out infinite",
        equalizer: "equalizer 1.1s ease-in-out infinite",
        shimmer: "shimmer 2.4s linear infinite",
        "spin-slow": "spin-slow 24s linear infinite",
      },
    },
  },
};
