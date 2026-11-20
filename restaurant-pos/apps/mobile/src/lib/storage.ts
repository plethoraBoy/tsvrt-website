import Storage from "expo-sqlite/kv-store";

/** Async JSON helpers over the SDK 58 documented SQLite-backed key-value store. */
export async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await Storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function writeJson<T>(key: string, value: T): Promise<void> {
  try {
    await Storage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be unavailable on web previews; in-memory state still works.
  }
}

export async function removeKey(key: string): Promise<void> {
  try {
    await Storage.removeItem(key);
  } catch {
    // Ignore storage failures.
  }
}
