import { translate, type Locale } from "@restaurant-pos/shared";

/**
 * Theme-builder copy lives in the shared EN/TA catalogs under
 * `themeBuilder.labels` and `themeBuilder.options`, so there is one
 * translation source for every client. Unknown keys keep the old fallback.
 */
export function builderLabel(locale: string, key: string): string {
  const path = `themeBuilder.labels.${key}`;
  const label = translate(locale as Locale, path);
  return label === path ? key : label;
}

export function builderOptionLabel(locale: string, value: string): string {
  const key = value.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
  if (!key) return value;
  const path = `themeBuilder.options.${key}`;
  const label = translate(locale as Locale, path);
  return label === path ? value : label;
}

export const COLOR_FIELD_GROUPS: Array<{ title: string; keys: Array<keyof import("@/store/themeBuilderStore").ThemeColors> }> = [
  { title: "section.core", keys: ["background", "foreground", "card", "surface", "secondary", "accent", "primary", "header", "navigation", "textSecondary", "muted", "border", "divider", "hover", "active", "focus", "selection", "link"] },
  { title: "section.buttons", keys: ["buttonPrimary", "buttonPrimaryText", "buttonPrimaryHover", "buttonSecondary", "buttonSecondaryText", "buttonSuccess", "buttonDanger", "buttonWarning", "buttonOutline", "buttonGhost", "buttonBorder", "buttonHover", "buttonActive", "buttonDisabled"] },
  { title: "section.cards", keys: ["cardBorder", "cardTitle", "cardDescription", "sectionBackground", "sectionBorder", "sectionTitle", "sectionSubtitle"] },
  { title: "section.sidebar", keys: ["sidebar", "sidebarForeground", "sidebarMuted", "sidebarActive", "sidebarBorder", "sidebarIcon", "sidebarIndicator", "topbarText", "searchBackground", "searchBorder"] },
  { title: "section.inputs", keys: ["inputBackground", "inputText", "inputPlaceholder", "inputBorder", "inputFocus", "inputError", "inputSuccess"] },
  { title: "section.tables", keys: ["tableHeader", "tableHeaderText", "tableBody", "tableAlt", "tableHover", "tableBorder"] },
  { title: "section.overlays", keys: ["modalBackground", "backdrop", "dropdownBackground", "tooltipBackground", "tooltipText"] },
  { title: "section.badges", keys: ["badgeSuccess", "badgeWarning", "badgeDanger", "badgeInfo", "badgeNeutral"] },
  { title: "section.icons", keys: ["icon", "iconHover", "iconActive"] },
];

export const PALETTE_SWATCHES = [
  "#4f46e5", "#2563eb", "#0284c7", "#059669", "#16a34a", "#d97706", "#dc2626", "#7c3aed",
  "#0f172a", "#334155", "#64748b", "#94a3b8", "#e2e8f0", "#f8fafc", "#ffffff", "#111827",
];
