import { MaterialCommunityIcons } from "@expo/vector-icons";
import { createOfflineOperation } from "@restaurant-pos/business-logic";
import { TABLE_STATUSES, type TableStatus } from "@restaurant-pos/types";
import { useEffect, useState } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import { SyncBanner } from "@/components/SyncBanner";
import { Can } from "@/components/designSystem";
import {
  Alert,
  Button,
  ButtonGroup,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  ScreenTitle,
  SectionTitle,
  Segmented,
} from "@/components/ui";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useFloors, useUpdateTableStatus } from "@/hooks/useApiQueries";
import { ACTION_PERMISSIONS } from "@/lib/access";
import { resolveLocalizedError } from "@/lib/messages";
import { classifySyncFailure } from "@/lib/syncErrors";
import { useAccess } from "@/providers/AccessProvider";
import { useNotificationStore } from "@/stores/notifications";
import { useOfflineStore } from "@/stores/offline";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

type PendingStatuses = Partial<Record<string, TableStatus>>;

function tone(status: TableStatus): "success" | "warning" | "danger" | "info" | "neutral" {
  if (status === "AVAILABLE") return "success";
  if (status === "OCCUPIED") return "danger";
  if (status === "RESERVED") return "warning";
  return "info";
}

export default function TablesScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors, spacing } = useAppTheme();
  const { can } = useAccess();
  const canManageTables = can(ACTION_PERMISSIONS.manageTables);
  const { width } = useWindowDimensions();
  const online = useOnlineStatus();
  const floors = useFloors();
  const update = useUpdateTableStatus();
  const [filter, setFilter] = useState<TableStatus | "ALL">("ALL");
  const [pendingStatuses, setPendingStatuses] = useState<PendingStatuses>({});
  const [queueError, setQueueError] = useState<string | null>(null);

  const contentWidth = Math.max(0, width - spacing.page * 2);
  const cardWidth = {
    flexBasis: Math.min(320, contentWidth),
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    maxWidth: "100%",
    marginBottom: 8,
  } as const;

  // Clear an optimistic status once the query reflects the confirmed value.
  useEffect(() => {
    const pendingIds = Object.keys(pendingStatuses);
    if (pendingIds.length === 0 || !floors.data) return;
    const confirmed = new Set<string>();
    for (const floor of floors.data) {
      for (const table of floor.tables ?? []) {
        if (pendingStatuses[table.id] === table.status) confirmed.add(table.id);
      }
    }
    if (confirmed.size === 0) return;
    // Defer cleanup so the effect does not trigger a cascading render; the
    // optimistic override is still cleared as soon as the query catches up.
    queueMicrotask(() => {
      setPendingStatuses((current) => {
        const next = { ...current };
        for (const id of confirmed) delete next[id];
        return next;
      });
    });
  }, [floors.data, pendingStatuses]);

  function clearPending(tableId: string) {
    setPendingStatuses((current) => {
      if (!(tableId in current)) return current;
      const next = { ...current };
      delete next[tableId];
      return next;
    });
  }

  async function changeStatus(tableId: string, status: TableStatus) {
    if (!canManageTables) return;
    // Show the requested status immediately; the card keeps this override while
    // the change is queued or in flight.
    setPendingStatuses((current) => ({ ...current, [tableId]: status }));
    setQueueError(null);

    let synced = false;
    if (online) {
      try {
        await update.mutateAsync({ tableId, status });
        synced = true;
      } catch (error) {
        // A rejected update must not be replayed from the offline queue.
        if (classifySyncFailure(error) === "terminal") {
          clearPending(tableId);
          setQueueError(resolveLocalizedError(locale, error, "api.errors.validationFailed"));
          return;
        }
        // Keep transport/server failures visible, then queue below.
      }
    }

    if (synced) {
      clearPending(tableId);
      // The mutation hook invalidates ["floors"]; refetch here as well so the
      // screen cannot stay stale if the invalidation is skipped.
      void floors.refetch();
      return;
    }

    try {
      await useOfflineStore.getState().enqueue(
        createOfflineOperation({ type: "UPDATE_TABLE", payload: { tableId, status } }),
      );
    } catch {
      clearPending(tableId);
      setQueueError(t("common.states.error"));
      return;
    }
    try {
      await useNotificationStore.getState().add({
        titleKey: "tables.title",
        bodySegments: [{ key: `tables.status.${status}` }, { key: "common.states.offline" }],
        kind: "info",
      });
    } catch {
      // The status change is already durable; a failed notification is not fatal.
    }
  }

  return (
    <Screen onRefresh={() => void floors.refetch()} refreshing={floors.isFetching}>
      <ScreenTitle
        title={t("tables.title")}
        subtitle={t("tables.subtitle")}
        eyebrow={t("app.name")}
        icon={<MaterialCommunityIcons name="table-furniture" size={22} color={colors.primary} />}
      />
      <SyncBanner />
      <Segmented
        options={[
          { label: t("orders.all"), value: "ALL" as const },
          ...TABLE_STATUSES.map((value) => ({ label: t(`tables.status.${value}`), value })),
        ]}
        value={filter}
        onChange={setFilter}
        variant="primary"
      />

      {floors.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
      {floors.isError ? (
        <ErrorState
          message={t("common.states.error")}
          description={resolveLocalizedError(locale, floors.error, "common.states.offline")}
          retryLabel={t("common.actions.retry")}
          onRetry={() => void floors.refetch()}
        />
      ) : null}
      {update.isError ? (
        <Alert
          tone="danger"
          title={t("common.states.error")}
          description={resolveLocalizedError(locale, update.error, "common.states.offline")}
        />
      ) : null}
      {queueError ? <Alert tone="danger" title={queueError} /> : null}

      {!floors.isLoading && !floors.isError
        ? (floors.data ?? []).map((floor) => {
            const tables = (floor.tables ?? []).filter((table) => {
              const effectiveStatus = pendingStatuses[table.id] ?? table.status;
              return filter === "ALL" || effectiveStatus === filter;
            });
            if (tables.length === 0) return null;
            return (
              <View key={floor.id}>
                <SectionTitle title={floor.name} />
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {tables.map((table) => {
                    const effectiveStatus = pendingStatuses[table.id] ?? table.status;
                    const queued = Boolean(pendingStatuses[table.id]);
                    return (
                      <Card key={table.id} style={cardWidth}>
                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", minWidth: 0 }}>
                          <Text
                            style={{
                              color: colors.foreground,
                              fontWeight: "700",
                              fontSize: 16,
                              flexShrink: 1,
                              minWidth: 0,
                            }}
                            numberOfLines={1}
                          >
                            {t("tables.table", { number: table.number })}
                          </Text>
                          <Chip
                            label={t(`tables.status.${effectiveStatus}`)}
                            tone={tone(effectiveStatus)}
                            dot
                            style={{ flexShrink: 0 }}
                          />
                        </View>
                        <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 6 }}>
                          {t("tables.capacity", { count: table.capacity })}
                        </Text>
                        {queued ? (
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8, minWidth: 0 }}>
                            <Chip
                              label={t("common.states.offline")}
                              tone="warning"
                              variant="soft"
                              dot
                              style={{ flexShrink: 0 }}
                            />
                            <Text
                              style={{ color: colors.mutedForeground, fontSize: 11, flexShrink: 1, minWidth: 0 }}
                              numberOfLines={1}
                            >
                              {t("offline.pending", { count: 1 })}
                            </Text>
                          </View>
                        ) : null}
                        <Can allowed={canManageTables}>
                          <ButtonGroup variant="secondary" size="sm" fullWidth style={{ marginTop: 12 }}>
                            {TABLE_STATUSES.filter((status) => status !== effectiveStatus).map((status) => (
                              <Button
                                key={status}
                                label={t(`tables.status.${status}`)}
                                onPress={() => void changeStatus(table.id, status)}
                                style={{ flex: 1 }}
                              />
                            ))}
                          </ButtonGroup>
                        </Can>
                      </Card>
                    );
                  })}
                </View>
              </View>
            );
          })
        : null}

      {!floors.isLoading && !floors.isError && (floors.data ?? []).length === 0 ? (
        <EmptyState message={t("common.states.empty")} />
      ) : null}
    </Screen>
  );
}
