import { MaterialCommunityIcons } from "@expo/vector-icons";
import { createOfflineOperation } from "@restaurant-pos/business-logic";
import { TABLE_STATUSES, type DiningTable, type TableStatus } from "@restaurant-pos/types";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, Text, useWindowDimensions, View, type ListRenderItem, type StyleProp, type ViewStyle } from "react-native";
import { SyncBanner } from "@/components/SyncBanner";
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

interface FloorSection {
  id: string;
  name: string;
  tables: DiningTable[];
}

function tone(status: TableStatus): "success" | "warning" | "danger" | "info" | "neutral" {
  if (status === "AVAILABLE") return "success";
  if (status === "OCCUPIED") return "danger";
  if (status === "RESERVED") return "warning";
  return "info";
}

const sectionKeyExtractor = (section: FloorSection) => section.id;

/** Memoized table card; status buttons are built from a stable status list. */
const TableCard = memo(function TableCard({
  table,
  effectiveStatus,
  queued,
  canManage,
  cardStyle,
  onStatusChange,
}: {
  table: DiningTable;
  effectiveStatus: TableStatus;
  queued: boolean;
  canManage: boolean;
  cardStyle: StyleProp<ViewStyle>;
  onStatusChange: (id: string, status: TableStatus) => void;
}) {
  const t = useT();
  const { colors } = useAppTheme();
  const statusOptions = useMemo(() => TABLE_STATUSES.filter((status) => status !== effectiveStatus), [effectiveStatus]);
  const handleStatus = useCallback(
    (status: TableStatus) => onStatusChange(table.id, status),
    [onStatusChange, table.id],
  );
  return (
    <Card style={cardStyle}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", minWidth: 0 }}>
        <Text
          style={{ color: colors.foreground, fontWeight: "700", fontSize: 16, flexShrink: 1, minWidth: 0 }}
          numberOfLines={1}
        >
          {t("tables.table", { number: table.number })}
        </Text>
        <Chip label={t(`tables.status.${effectiveStatus}`)} tone={tone(effectiveStatus)} dot style={{ flexShrink: 0 }} />
      </View>
      <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 6 }}>
        {t("tables.capacity", { count: table.capacity })}
      </Text>
      {queued ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8, minWidth: 0 }}>
          <Chip label={t("common.states.offline")} tone="warning" variant="soft" dot style={{ flexShrink: 0 }} />
          <Text style={{ color: colors.mutedForeground, fontSize: 11, flexShrink: 1, minWidth: 0 }} numberOfLines={1}>
            {t("offline.pending", { count: 1 })}
          </Text>
        </View>
      ) : null}
      {canManage ? (
        <ButtonGroup variant="secondary" size="sm" fullWidth style={{ marginTop: 12 }}>
          {statusOptions.map((status) => (
            <Button
              key={status}
              label={t(`tables.status.${status}`)}
              onPress={() => handleStatus(status)}
              style={{ flex: 1 }}
            />
          ))}
        </ButtonGroup>
      ) : null}
    </Card>
  );
});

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
  const cardWidth = useMemo(
    () => ({
      flexBasis: Math.min(320, contentWidth),
      flexGrow: 1,
      flexShrink: 1,
      minWidth: 0,
      maxWidth: "100%",
      marginBottom: 8,
    }),
    [contentWidth],
  );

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

  const clearPending = useCallback((tableId: string) => {
    setPendingStatuses((current) => {
      if (!(tableId in current)) return current;
      const next = { ...current };
      delete next[tableId];
      return next;
    });
  }, []);

  const changeStatus = useCallback(async (tableId: string, status: TableStatus) => {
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
  }, [canManageTables, clearPending, floors, locale, online, t, update]);

  const sections = useMemo<FloorSection[]>(
    () =>
      (floors.data ?? []).flatMap((floor) => {
        const tables = (floor.tables ?? []).filter((table) => {
          const effectiveStatus = pendingStatuses[table.id] ?? table.status;
          return filter === "ALL" || effectiveStatus === filter;
        });
        return tables.length > 0 ? [{ id: floor.id, name: floor.name, tables }] : [];
      }),
    [floors.data, filter, pendingStatuses],
  );
  const handleStatusChange = useCallback(
    (tableId: string, status: TableStatus) => void changeStatus(tableId, status),
    [changeStatus],
  );
  const renderSection = useCallback<ListRenderItem<FloorSection>>(
    ({ item }) => (
      <View>
        <SectionTitle title={item.name} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {item.tables.map((table) => {
            const effectiveStatus = pendingStatuses[table.id] ?? table.status;
            return (
              <TableCard
                key={table.id}
                table={table}
                effectiveStatus={effectiveStatus}
                queued={Boolean(pendingStatuses[table.id])}
                canManage={canManageTables}
                cardStyle={cardWidth}
                onStatusChange={handleStatusChange}
              />
            );
          })}
        </View>
      </View>
    ),
    [canManageTables, cardWidth, handleStatusChange, pendingStatuses],
  );
  const header = useMemo(
    () => (
      <>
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
        {floors.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
      </>
    ),
    [colors.primary, filter, floors, locale, queueError, t, update],
  );
  const empty = useMemo(() => <EmptyState message={t("common.states.empty")} />, [t]);
  const refreshControl = useMemo(
    () => <RefreshControl refreshing={floors.isFetching} onRefresh={() => void floors.refetch()} />,
    [floors],
  );

  return (
    <Screen scroll={false}>
      <FlatList
        data={sections}
        keyExtractor={sectionKeyExtractor}
        renderItem={renderSection}
        initialNumToRender={6}
        windowSize={5}
        ListHeaderComponent={header}
        ListEmptyComponent={!floors.isLoading && !floors.isError ? empty : undefined}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </Screen>
  );
}
