import type { TokenPair, TokenStorage } from "@restaurant-pos/api-client";
import { STORAGE_KEYS } from "@restaurant-pos/shared";
import * as SecureStore from "expo-secure-store";

// ApiClient's TokenStorage contract is synchronous, while SecureStore is
// asynchronous. Keep an in-memory mirror that is hydrated during bootstrap and
// serialise writes so a successful login is durable before navigation happens.
let cachedTokens: TokenPair | null = null;
let hydration: Promise<void> | null = null;
let writeQueue: Promise<void> = Promise.resolve();

export function hydrateTokens(): Promise<void> {
  if (!hydration) {
    hydration = (async () => {
      try {
        const raw = await SecureStore.getItemAsync(STORAGE_KEYS.auth);
        cachedTokens = raw ? (JSON.parse(raw) as TokenPair) : null;
      } catch {
        cachedTokens = null;
        // Allow a later foreground event to retry instead of caching failure forever.
        hydration = null;
      }
    })();
  }
  return hydration;
}

export function resetTokenHydration(): void {
  hydration = null;
}

/** Serialise writes while still reporting each operation's own failure. */
function queueWrite(action: () => Promise<void>): Promise<void> {
  const operation = writeQueue.catch(() => undefined).then(action);
  writeQueue = operation.catch(() => undefined);
  return operation;
}

async function persistTokens(tokens: TokenPair | null): Promise<void> {
  await hydrateTokens();
  const previous = cachedTokens;
  cachedTokens = tokens;
  try {
    await queueWrite(async () => {
      if (tokens) {
        await SecureStore.setItemAsync(STORAGE_KEYS.auth, JSON.stringify(tokens));
      } else {
        await SecureStore.deleteItemAsync(STORAGE_KEYS.auth);
      }
    });
  } catch (error) {
    cachedTokens = previous;
    throw error;
  }
}

/** Await this before declaring a login/session transition successful. */
export function persistTokensAsync(tokens: TokenPair): Promise<void> {
  return persistTokens(tokens);
}

/** Await this before navigating away after sign-out. */
export function clearTokensAsync(): Promise<void> {
  return persistTokens(null);
}

export const secureTokenStorage: TokenStorage = {
  getTokens: () => cachedTokens,
  setTokens: (tokens) => {
    void persistTokens(tokens).catch(() => undefined);
  },
  clear: () => {
    void persistTokens(null).catch(() => undefined);
  },
};

export function hasTokens(): boolean {
  return Boolean(cachedTokens?.accessToken);
}
