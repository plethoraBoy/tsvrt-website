import { useSyncExternalStore } from "react";

let currentTime = Date.now();
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  window.setInterval(() => {
    currentTime = Date.now();
    for (const listener of listeners) listener();
  }, 30_000);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return currentTime;
}

/** Current epoch milliseconds, refreshed periodically without impure render-time reads. */
export function useNow() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
