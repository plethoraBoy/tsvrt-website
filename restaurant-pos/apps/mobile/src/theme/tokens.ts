import { RESTAURANT_PALETTE } from "@restaurant-pos/configuration";

/**
 * Framework-free design tokens. This module is intentionally plain TypeScript
 * (no React Native / NativeWind imports) so it can be unit tested directly and
 * shared by the Tailwind config, the runtime `vars()` provider, and components
 * that need a concrete pixel value.
 */

export type ThemeMode = "light" | "dark";

export interface SemanticColors {
  background: string;
  foreground: string;
  surface: string;
  card: string;
  cardForeground: string;
  primary: string;
  primaryForeground: string;
  primaryHover: string;
  secondary: string;
  muted: string;
  mutedForeground: string;
  border: string;
  input: string;
  ring: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
}

const light = RESTAURANT_PALETTE.light;
const dark = RESTAURANT_PALETTE.dark;

/** Required semantic vocabulary. Values mirror the shared restaurant palette. */
export const COLOR_TOKENS: Record<ThemeMode, SemanticColors> = {
  light: {
    background: light.background,
    foreground: light.foreground,
    surface: light.card,
    card: light.card,
    cardForeground: light.cardForeground,
    primary: light.primary,
    primaryForeground: light.primaryForeground,
    primaryHover: "#1d4ed8",
    secondary: light.secondary,
    muted: light.muted,
    mutedForeground: light.mutedForeground,
    border: light.border,
    input: light.input,
    ring: light.ring,
    success: light.success,
    warning: light.warning,
    danger: light.destructive,
    info: light.info,
  },
  dark: {
    background: dark.background,
    foreground: dark.foreground,
    surface: dark.card,
    card: dark.card,
    cardForeground: dark.cardForeground,
    primary: dark.primary,
    primaryForeground: dark.primaryForeground,
    primaryHover: "#93c5fd",
    secondary: dark.secondary,
    muted: dark.muted,
    mutedForeground: dark.mutedForeground,
    border: dark.border,
    input: dark.input,
    ring: dark.ring,
    success: dark.success,
    warning: dark.warning,
    danger: dark.destructive,
    info: dark.info,
  },
};

/** 8pt rhythm with 4px half-steps for optical alignment. */
export const SPACING = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const RADII = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

/** Elevation is expressed as Tailwind boxShadow strings (NativeWind compiles
 * these to the correct native shadow primitives). */
export const ELEVATION = {
  none: "none",
  sm: "0 1px 2px rgba(15, 23, 42, 0.06)",
  md: "0 4px 12px rgba(15, 23, 42, 0.10)",
  lg: "0 12px 32px rgba(15, 23, 42, 0.14)",
} as const;

export interface TypeStep {
  fontSize: number;
  lineHeight: number;
  fontWeight: "400" | "500" | "600" | "700";
  tabular?: boolean;
}

/**
 * One typeface – the platform system face. There are no bundled .ttf/.otf
 * files in apps/mobile/assets, so expo-font has nothing to preload and the
 * default React Native face is used on both platforms. `price`/`total` steps
 * are tabular so amounts stay aligned in cart and receipt lists.
 */
export const TYPOGRAPHY = {
  typeface: {
    family: "system",
    loadedWithExpoFont: false,
    note: "No font assets are bundled; React Native's system face is used.",
  },
  scale: {
    caption: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
    label: { fontSize: 13, lineHeight: 18, fontWeight: "600" },
    body: { fontSize: 14, lineHeight: 20, fontWeight: "400" },
    "card-title": { fontSize: 15, lineHeight: 22, fontWeight: "600" },
    title: { fontSize: 17, lineHeight: 24, fontWeight: "700" },
    "section-title": { fontSize: 20, lineHeight: 28, fontWeight: "700" },
    display: { fontSize: 28, lineHeight: 34, fontWeight: "700" },
    price: { fontSize: 20, lineHeight: 26, fontWeight: "700", tabular: true },
    "price-lg": { fontSize: 32, lineHeight: 38, fontWeight: "700", tabular: true },
    total: { fontSize: 16, lineHeight: 22, fontWeight: "700", tabular: true },
  } satisfies Record<string, TypeStep>,
} as const;

/** NativeWind media-query breakpoints; phone is the unqualified default. */
export const BREAKPOINTS = {
  phone: 0,
  sm: 640,
  md: 768,
  tablet: 768,
  lg: 1024,
  xl: 1280,
} as const;

/** Every interactive control is at least 48dp (accessibility minimum). */
export const TOUCH_TARGET = {
  min: 48,
  keypadKey: 56,
  primaryButton: 48,
  iconButton: 48,
} as const;

/** Motion durations in milliseconds, used by reanimated press feedback. */
export const MOTION = {
  pressIn: 90,
  pressOut: 160,
  toast: 220,
  sheet: 260,
  shimmer: 900,
} as const;

export const DESIGN_TOKENS = {
  color: COLOR_TOKENS,
  spacing: SPACING,
  radius: RADII,
  elevation: ELEVATION,
  typography: TYPOGRAPHY,
  breakpoints: BREAKPOINTS,
  touchTarget: TOUCH_TARGET,
  motion: MOTION,
} as const;
