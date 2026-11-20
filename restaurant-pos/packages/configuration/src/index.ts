export const APPEARANCE_MODES = ["light", "dark", "system"] as const;
export type AppearanceMode = (typeof APPEARANCE_MODES)[number];

export const RESOLVED_THEMES = ["light", "dark"] as const;
export type ResolvedTheme = (typeof RESOLVED_THEMES)[number];

export const LOCALES = ["en", "ta"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_APPEARANCE: AppearanceMode = "system";
export const DEFAULT_LOCALE: Locale = "en";

export const DESIGN_TOKENS = {
  color: {
    background: "--background",
    foreground: "--foreground",
    card: "--card",
    cardForeground: "--card-foreground",
    primary: "--primary",
    primaryForeground: "--primary-foreground",
    secondary: "--secondary",
    muted: "--muted",
    mutedForeground: "--muted-foreground",
    accent: "--accent",
    destructive: "--destructive",
    border: "--border",
    input: "--input",
    ring: "--ring",
    success: "--success",
    warning: "--warning",
    info: "--info"
  },
  radius: {
    sm: "--radius-sm",
    md: "--radius-md",
    lg: "--radius-lg",
    xl: "--radius-xl"
  },
  shadow: {
    sm: "--shadow-sm",
    md: "--shadow-md",
    lg: "--shadow-lg"
  },
  spacing: {
    page: "--space-page",
    panel: "--space-panel",
    card: "--space-card"
  },
  font: {
    sans: "--font-sans",
    tamil: "--font-tamil"
  }
} as const;

/**
 * Restaurant-first palette shared by web, SPA and native clients.
 * CSS-variable names stay in DESIGN_TOKENS; these are the concrete values.
 */
export const RESTAURANT_PALETTE = {
  light: {
    background: "#f6f2e9",
    foreground: "#1f2924",
    card: "#fffdf8",
    cardForeground: "#1f2924",
    primary: "#1f4d3d",
    primaryForeground: "#fff9ee",
    secondary: "#e2dbce",
    muted: "#f1ece1",
    mutedForeground: "#6c756c",
    accent: "#c26a45",
    destructive: "#b4463a",
    border: "#e2dbce",
    input: "#e2dbce",
    ring: "#1f4d3d",
    success: "#2f8f6b",
    warning: "#c98525",
    info: "#3c6e72",
    gold: "#b78d36",
    sand: "#e2dbce",
    terracotta: "#c26a45"
  },
  dark: {
    background: "#121a17",
    foreground: "#f2eee4",
    card: "#1a2420",
    cardForeground: "#f2eee4",
    primary: "#8fd3b4",
    primaryForeground: "#10231b",
    secondary: "#202c26",
    muted: "#202c26",
    mutedForeground: "#a9b3a8",
    accent: "#e08a63",
    destructive: "#f08375",
    border: "#304038",
    input: "#304038",
    ring: "#8fd3b4",
    success: "#5fd3a0",
    warning: "#e2a84f",
    info: "#7fb7b9",
    gold: "#d8b45e",
    sand: "#304038",
    terracotta: "#e08a63"
  },
  brand: {
    charcoal: "#1f2924",
    forest: "#1f4d3d",
    forestDeep: "#14362b",
    ivory: "#f6f2e9",
    sand: "#e2dbce",
    terracotta: "#c26a45",
    gold: "#b78d36"
  }
} as const;

export const API_ROUTES = {
  auth: {
    login: "/auth/login",
    refresh: "/auth/refresh",
    logout: "/auth/logout",
    me: "/auth/me"
  },
  branches: "/branches",
  categories: "/categories",
  menuItems: "/menu-items",
  floors: "/floors",
  orders: "/orders",
  kitchen: "/kitchen/tickets",
  payments: "/payments",
  customers: "/customers",
  users: "/users",
  inventory: "/ingredients/inventory",
  reports: {
    dashboard: "/reports/dashboard",
    sales: "/reports/sales"
  }
} as const;

export const DEFAULT_API_BASE_URL = "/api";
export const DEFAULT_SOCKET_PATH = "/socket.io";
