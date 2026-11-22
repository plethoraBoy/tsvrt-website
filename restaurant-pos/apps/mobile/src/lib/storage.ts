/**
 * Web-safe JSON storage. Native builds resolve `storage.native.ts`, which uses
 * the SQLite-backed key/value store. On web, localStorage keeps the Expo web
 * preview usable without pulling in the SQLite web worker.
 */
const memory = new Map<string, string>();

function localStore(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = localStore()?.getItem(key) ?? memory.get(key) ?? null;
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function writeJson<T>(key: string, value: T): Promise<void> {
  const serialized = JSON.stringify(value);
  memory.set(key, serialized);
  try {
    localStore()?.setItem(key, serialized);
  } catch {
    // Local memory remains available when browser storage is blocked.
  }
}

export async function removeKey(key: string): Promise<void> {
  memory.delete(key);
  try {
    localStore()?.removeItem(key);
  } catch {
    // Ignore storage failures.
  }
}
