import type { TokenPair, TokenStorage } from "@restaurant-pos/api-client";
import { STORAGE_KEYS } from "@restaurant-pos/shared";
import * as SecureStore from "expo-secure-store";

// ApiClient's TokenStorage contract is synchronous, while SecureStore is
// asynchronous. Keep an in-memory mirror that is hydrated once during bootstrap
// and written through on every mutation.
let cachedTokens: TokenPair | null = null;
let hydration: Promise<void> | null = null;

export function hydrateTokens(): Promise<void> {
  if (!hydration) {
    hydration = (async () => {
      try {
        const raw = await SecureStore.getItemAsync(STORAGE_KEYS.auth);
        cachedTokens = raw ? (JSON.parse(raw) as TokenPair) : null;
      } catch {
        cachedTokens = null;
      }
    })();
  }
  return hydration;
}

function persist(tokens: TokenPair | null): void {
  try {
    if (tokens) {
      void SecureStore.setItemAsync(STORAGE_KEYS.auth, JSON.stringify(tokens));
    } else {
      void SecureStore.deleteItemAsync(STORAGE_KEYS.auth);
    }
  } catch {
    // SecureStore may be unavailable on web; the in-memory mirror still works.
  }
}

export const secureTokenStorage: TokenStorage = {
  getTokens: () => cachedTokens,
  setTokens: (tokens) => {
    cachedTokens = tokens;
    persist(tokens);
  },
  clear: () => {
    cachedTokens = null;
    persist(null);
  },
};

export function hasTokens(): boolean {
  return Boolean(cachedTokens?.accessToken);
}
