import { nextSyncStatus } from "@restaurant-pos/business-logic";
import { SYNC_CONFIG } from "@restaurant-pos/shared";
import { useCallback, useEffect } from "react";
import { resolveErrorKey } from "@/lib/messages";
import { OFFLINE_OPERATION_LABEL_KEYS } from "@/lib/offlineMessages";
import { queryClient as appQueryClient } from "@/lib/queryClient";
import { dispatchOfflineOperation } from "@/lib/syncDispatcher";
import { useLocalOrdersStore } from "@/stores/localOrders";
import { useNotificationStore } from "@/stores/notifications";
import { useOfflineStore } from "@/stores/offline";
import { useOnlineStatus } from "./useOnlineStatus";

export interface SyncEngine {
  syncNow: () => Promise<void>;
  pending: number;
  syncing: boolean;
}

export function useSyncEngine(): SyncEngine {
  const operations = useOfflineStore((state) => state.operations);
  const syncing = useOfflineStore((state) => state.syncing);
  const online = useOnlineStatus();

  const syncNow = useCallback(async () => {
    const store = useOfflineStore.getState();
    if (!online || store.syncing) return;

    const queue = store.operations
      .filter((operation) => operation.status !== "FAILED")
      .slice(0, SYNC_CONFIG.batchSize);
    if (queue.length === 0) return;

    store.setSyncing(true);
    try {
      for (const operation of queue) {
        const operationKey =
          OFFLINE_OPERATION_LABEL_KEYS[operation.type] ?? "syncStatus.status.pending";
        try {
          await dispatchOfflineOperation(operation);
          await useOfflineStore.getState().remove(operation.id);
          if (operation.type === "CREATE_ORDER") {
            const payload = operation.payload as { id?: string };
            const localOrderId = payload.id ?? operation.idempotencyKey;
            await useLocalOrdersStore.getState().markSynced(localOrderId);
          }
          await useNotificationStore.getState().add({
            titleKey: "notifications.syncComplete",
            bodyKey: operationKey,
            kind: "sync",
          });
        } catch (error) {
          const attempts = operation.attempts + 1;
          const errorKey = resolveErrorKey(error, "api.errors.internal");
          await useOfflineStore.getState().patch(operation.id, {
            attempts,
            status: nextSyncStatus(attempts, SYNC_CONFIG.maxAttempts),
            lastError: errorKey,
          });
          if (attempts >= SYNC_CONFIG.maxAttempts) {
            await useNotificationStore.getState().add({
              titleKey: "notifications.syncFailed",
              bodySegments: [{ key: operationKey }, { key: errorKey }],
              kind: "sync",
            });
          }
        }
      }
      await appQueryClient.invalidateQueries();
    } finally {
      useOfflineStore.getState().setSyncing(false);
    }
  }, [online]);

  useEffect(() => {
    if (online && operations.length > 0 && !syncing) void syncNow();
  }, [online, operations.length, syncing, syncNow]);

  return { syncNow, pending: operations.length, syncing };
}
