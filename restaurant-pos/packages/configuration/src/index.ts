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
    subtle: "--subtle",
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
    xs: "--radius-xs",
    sm: "--radius-sm",
    md: "--radius-md",
    lg: "--radius-lg",
    xl: "--radius-xl"
  },
  fontSize: {
    micro: "--font-size-micro",
    caption: "--font-size-caption",
    metric: "--font-size-metric"
  },
  tracking: {
    label: "--tracking-label",
    labelWide: "--tracking-label-wide"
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
  border: {
    strong: "--border-width-strong"
  },
  layout: {
    contentMaxWidth: "--layout-content-max-width",
    contentWideMaxWidth: "--layout-content-wide-max-width",
    sidebarMobileWidth: "--layout-sidebar-mobile-width",
    sidebarMobileViewportMax: "--layout-sidebar-mobile-viewport-max",
    menuTileMinWidth: "--layout-menu-tile-min-width",
    tableDetailMinWidth: "--layout-table-detail-min-width",
    posCartWidthSm: "--layout-pos-cart-width-sm",
    posCartWidthMd: "--layout-pos-cart-width-md",
    posCartWidthLg: "--layout-pos-cart-width-lg",
    posMenuRailWidthMd: "--layout-pos-menu-rail-width-md",
    posMenuRailWidthLg: "--layout-pos-menu-rail-width-lg",
    posBadgeMinWidthSm: "--layout-pos-badge-min-width-sm",
    posBadgeMinWidthLg: "--layout-pos-badge-min-width-lg",
    toastMaxWidth: "--layout-toast-max-width",
    toastCompactMaxWidth: "--layout-toast-compact-max-width",
    toastViewportWidth: "--layout-toast-viewport-width",
    modalMaxHeightLg: "--layout-modal-max-height-lg",
    modalMaxHeightXl: "--layout-modal-max-height-xl"
  },
  zIndex: {
    stickyHeader: "--z-sticky-header",
    sheet: "--z-sheet",
    toast: "--z-toast",
    tooltip: "--z-tooltip",
    themeOverlay: "--z-theme-overlay",
    themeDrawer: "--z-theme-drawer",
    dialog: "--z-dialog",
    dialogForeground: "--z-dialog-foreground",
    dropdown: "--z-dropdown"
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
    background: "#f8fafc",
    foreground: "#0f172a",
    card: "#ffffff",
    cardForeground: "#0f172a",
    primary: "#4f46e5",
    primaryForeground: "#ffffff",
    secondary: "#f1f5f9",
    muted: "#f1f5f9",
    mutedForeground: "#475569",
    subtle: "#94a3b8",
    accent: "#eef2ff",
    destructive: "#dc2626",
    border: "#e2e8f0",
    divider: "#f1f5f9",
    header: "#ffffff",
    navigation: "#111827",
    backdrop: "#0f172a",
    sidebar: "#111827",
    sidebarForeground: "#f8fafc",
    sidebarMuted: "#94a3b8",
    sidebarActive: "#1f2937",
    sidebarBorder: "#1f2937",
    input: "#e2e8f0",
    ring: "#4f46e5",
    success: "#16a34a",
    warning: "#d97706",
    info: "#2563eb",
    gold: "#d97706",
    sand: "#f1f5f9",
    terracotta: "#dc2626"
  },
  dark: {
    background: "#0f172a",
    foreground: "#e2e8f0",
    card: "#111827",
    cardForeground: "#e2e8f0",
    primary: "#4f46e5",
    primaryForeground: "#ffffff",
    secondary: "#1e293b",
    muted: "#1e293b",
    mutedForeground: "#94a3b8",
    subtle: "#64748b",
    accent: "#1e293b",
    destructive: "#f87171",
    border: "#334155",
    divider: "#1e293b",
    header: "#111827",
    navigation: "#111827",
    backdrop: "#020617",
    sidebar: "#020617",
    sidebarForeground: "#f8fafc",
    sidebarMuted: "#94a3b8",
    sidebarActive: "#1e293b",
    sidebarBorder: "#1e293b",
    input: "#334155",
    ring: "#4f46e5",
    success: "#4ade80",
    warning: "#fbbf24",
    info: "#60a5fa",
    gold: "#fbbf24",
    sand: "#1e293b",
    terracotta: "#f87171"
  },
  brand: {
    charcoal: "#111827",
    forest: "#1e293b",
    forestDeep: "#111827",
    ivory: "#ffffff",
    black: "#000000",
    sand: "#f1f5f9",
    terracotta: "#dc2626",
    gold: "#d97706"
  }
} as const;

/** Values used by the no-flash boot script before the theme store hydrates. */
export const THEME_SCRIPT_FALLBACKS = {
  dark: RESTAURANT_PALETTE.dark,
  light: RESTAURANT_PALETTE.light,
  invalidColor: RESTAURANT_PALETTE.brand.black,
  contrastDark: RESTAURANT_PALETTE.light.foreground,
  contrastLight: RESTAURANT_PALETTE.light.card,
  mediaOverlay: RESTAURANT_PALETTE.light.foreground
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
