import { create } from "zustand";

export const POS_LAYOUT_STORAGE_KEY = "pos_layout_v1";

export type PosLayoutMode = "standard" | "touch";

interface PosLayoutState {
  mode: PosLayoutMode;
  hydrate: () => void;
  setMode: (mode: PosLayoutMode) => void;
  toggle: () => void;
  reset: () => void;
}

function readStoredMode(): PosLayoutMode {
  if (typeof window === "undefined") return "standard";
  try {
    return window.localStorage.getItem(POS_LAYOUT_STORAGE_KEY) === "touch" ? "touch" : "standard";
  } catch {
    return "standard";
  }
}

function persistMode(mode: PosLayoutMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(POS_LAYOUT_STORAGE_KEY, mode);
  } catch {
    // Storage can be unavailable in private browsing; the in-memory mode still works.
  }
}

export const usePosLayoutStore = create<PosLayoutState>((set, get) => ({
  mode: "standard",
  hydrate: () => set({ mode: readStoredMode() }),
  setMode: (mode) => {
    persistMode(mode);
    set({ mode });
  },
  toggle: () => {
    const next: PosLayoutMode = get().mode === "touch" ? "standard" : "touch";
    persistMode(next);
    set({ mode: next });
  },
  reset: () => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(POS_LAYOUT_STORAGE_KEY);
      } catch {
        // Storage may be unavailable; in-memory mode is still reset.
      }
    }
    set({ mode: "standard" });
  },
}));
