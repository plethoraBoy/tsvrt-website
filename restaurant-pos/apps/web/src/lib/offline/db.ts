import Dexie, { type Table } from "dexie";
import type { IndexedCollection } from "@/lib/idb";
import type { QueueEntry } from "@/lib/queueStore";

/**
 * Single IndexedDB database for offline state. Version 1 adopts the existing
 * `operations` outbox store; later versions add cache tables without touching
 * the queue API. The server database remains authoritative.
 */
export class PosOfflineDatabase extends Dexie {
  operations!: Table<QueueEntry, string>;

  constructor() {
    super("pos-offline-queue");
    this.version(1).stores({
      operations: "id, &idempotencyKey, status, queuedAt",
    });
  }
}

export const offlineDb = new PosOfflineDatabase();

/** Adapter that keeps the existing queueStore interface while using Dexie. */
export function dexieCollection<T>(table: Table<T, string>): IndexedCollection<T> {
  return {
    getAll: () => table.toArray(),
    get: (key) => table.get(key),
    put: async (value) => {
      await table.put(value);
    },
    delete: async (key) => {
      await table.delete(key);
    },
    clear: async () => {
      await table.clear();
    },
    close: () => offlineDb.close(),
  };
}
