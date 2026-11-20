import {
  DEFAULT_APPEARANCE,
  DEFAULT_LOCALE,
  type AppearanceMode,
  type Locale,
} from "@restaurant-pos/configuration";
import { STORAGE_KEYS } from "@restaurant-pos/shared";
import { create } from "zustand";
import { readJson, writeJson } from "@/lib/storage";

interface PersistedPreferences {
  appearance: AppearanceMode;
  locale: Locale;
  branchId?: string;
}

interface PreferencesState extends PersistedPreferences {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setAppearance: (appearance: AppearanceMode) => Promise<void>;
  setLocale: (locale: Locale) => Promise<void>;
  setBranchId: (branchId?: string) => Promise<void>;
}

const defaults: PersistedPreferences = {
  appearance: DEFAULT_APPEARANCE,
  locale: DEFAULT_LOCALE,
};

export const usePreferencesStore = create<PreferencesState>((set, get) => {
  const persist = () => {
    const { appearance, locale, branchId } = get();
    void writeJson<PersistedPreferences>(STORAGE_KEYS.preferences, {
      appearance,
      locale,
      branchId,
    });
  };

  return {
    ...defaults,
    hydrated: false,
    hydrate: async () => {
      const saved = await readJson<PersistedPreferences>(STORAGE_KEYS.preferences, defaults);
      set({ ...saved, hydrated: true });
    },
    setAppearance: async (appearance) => {
      set({ appearance });
      persist();
    },
    setLocale: async (locale) => {
      set({ locale });
      persist();
    },
    setBranchId: async (branchId) => {
      set({ branchId });
      persist();
    },
  };
});
