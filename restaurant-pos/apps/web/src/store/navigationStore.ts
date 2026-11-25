import { create } from "zustand";

export const NAVIGATION_STATE_STORAGE_KEY = "pos_navigation_v1";

export const NAV_LAYOUTS = [
  "standard",
  "compact",
  "floating",
  "expanded",
  "horizontal",
  "topDropdown",
] as const;
export const MOBILE_NAV_MODES = ["drawer", "bottom"] as const;
export const NAV_SURFACES = ["solid", "transparent"] as const;

export type NavLayout = (typeof NAV_LAYOUTS)[number];
export type MobileNavMode = (typeof MOBILE_NAV_MODES)[number];
export type NavSurface = (typeof NAV_SURFACES)[number];

export interface NavigationState {
  hydrated: boolean;
  collapsed: boolean;
  expanded: Record<string, boolean>;
  layout: NavLayout;
  mobileMode: MobileNavMode;
  surface: NavSurface;
  favorites: string[];
  pinned: string[];
  recent: string[];
  hydrate: () => void;
  setCollapsed: (collapsed: boolean) => void;
  toggleSection: (section: string) => void;
  expandAll: (sections: readonly string[]) => void;
  setLayout: (layout: NavLayout) => void;
  setMobileMode: (mode: MobileNavMode) => void;
  setSurface: (surface: NavSurface) => void;
  toggleFavorite: (id: string) => void;
  togglePinned: (id: string) => void;
  recordVisit: (id: string) => void;
  resetPersonal: () => void;
  reset: () => void;
}

interface PersistedState {
  collapsed: boolean;
  expanded: Record<string, boolean>;
  layout: NavLayout;
  mobileMode: MobileNavMode;
  surface: NavSurface;
  favorites: string[];
  pinned: string[];
  recent: string[];
}

const DEFAULT_STATE: PersistedState = {
  collapsed: false,
  expanded: {},
  layout: "standard",
  mobileMode: "bottom",
  surface: "solid",
  favorites: [],
  pinned: [],
  recent: [],
};

const MAX_RECENT = 8;
const MAX_PERSONAL = 12;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function uniqueStrings(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || !item || seen.has(item)) continue;
    seen.add(item);
    result.push(item);
    if (result.length >= limit) break;
  }
  return result;
}

function readPersisted(): PersistedState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(NAVIGATION_STATE_STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return DEFAULT_STATE;
    const expanded: Record<string, boolean> = {};
    if (isRecord(parsed.expanded)) {
      for (const [key, value] of Object.entries(parsed.expanded)) {
        if (typeof value === "boolean") expanded[key] = value;
      }
    }
    return {
      collapsed: typeof parsed.collapsed === "boolean" ? parsed.collapsed : false,
      expanded,
      layout: NAV_LAYOUTS.includes(parsed.layout as NavLayout)
        ? (parsed.layout as NavLayout)
        : "standard",
      mobileMode: MOBILE_NAV_MODES.includes(parsed.mobileMode as MobileNavMode)
        ? (parsed.mobileMode as MobileNavMode)
        : "bottom",
      surface: NAV_SURFACES.includes(parsed.surface as NavSurface)
        ? (parsed.surface as NavSurface)
        : "solid",
      favorites: uniqueStrings(parsed.favorites, MAX_PERSONAL),
      pinned: uniqueStrings(parsed.pinned, MAX_PERSONAL),
      recent: uniqueStrings(parsed.recent, MAX_RECENT),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function persist(state: NavigationState): void {
  if (typeof window === "undefined") return;
  const payload: PersistedState = {
    collapsed: state.collapsed,
    expanded: state.expanded,
    layout: state.layout,
    mobileMode: state.mobileMode,
    surface: state.surface,
    favorites: state.favorites,
    pinned: state.pinned,
    recent: state.recent,
  };
  try {
    window.localStorage.setItem(NAVIGATION_STATE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Private browsing or storage quota must never break navigation.
  }
}

function toggleId(items: string[], id: string): string[] {
  return items.includes(id) ? items.filter((item) => item !== id) : [...items, id].slice(-MAX_PERSONAL);
}

/** Shared, persisted shell preferences. Backend permissions still govern access. */
export const useNavigationStore = create<NavigationState>((set, get) => ({
  ...DEFAULT_STATE,
  hydrated: false,
  hydrate: () => {
    const stored = readPersisted();
    set({ ...stored, hydrated: true });
  },
  setCollapsed: (collapsed) => {
    set({ collapsed });
    persist(get());
  },
  toggleSection: (section) => {
    const current = get().expanded;
    set({ expanded: { ...current, [section]: current[section] === false } });
    persist(get());
  },
  expandAll: (sections) => {
    const expanded: Record<string, boolean> = {};
    for (const section of sections) expanded[section] = true;
    set({ expanded });
    persist(get());
  },
  setLayout: (layout) => {
    set({ layout, collapsed: layout === "compact" });
    persist(get());
  },
  setMobileMode: (mobileMode) => {
    set({ mobileMode });
    persist(get());
  },
  setSurface: (surface) => {
    set({ surface });
    persist(get());
  },
  toggleFavorite: (id) => {
    set({ favorites: toggleId(get().favorites, id) });
    persist(get());
  },
  togglePinned: (id) => {
    set({ pinned: toggleId(get().pinned, id) });
    persist(get());
  },
  recordVisit: (id) => {
    set({ recent: [id, ...get().recent.filter((item) => item !== id)].slice(0, MAX_RECENT) });
    persist(get());
  },
  resetPersonal: () => {
    set({ favorites: [], pinned: [], recent: [] });
    persist(get());
  },
  reset: () => {
    set({ ...DEFAULT_STATE, hydrated: get().hydrated });
    persist(get());
  },
}));

export function navigationStateForTests(): PersistedState {
  const state = useNavigationStore.getState();
  return {
    collapsed: state.collapsed,
    expanded: state.expanded,
    layout: state.layout,
    mobileMode: state.mobileMode,
    surface: state.surface,
    favorites: state.favorites,
    pinned: state.pinned,
    recent: state.recent,
  };
}
