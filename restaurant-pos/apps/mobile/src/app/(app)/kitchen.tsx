import { MaterialCommunityIcons } from "@expo/vector-icons";
import { createOfflineOperation } from "@restaurant-pos/business-logic";
import { KITCHEN_STATIONS, type KitchenStation } from "@restaurant-pos/types";
import { KITCHEN_STATION_LABEL_KEYS } from "@restaurant-pos/shared";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, Text, View, type ListRenderItem } from "react-native";
import { SyncBanner } from "@/components/SyncBanner";
import { Can } from "@/components/designSystem";
import { Button, Card, Chip, EmptyState, ErrorState, LoadingState, Screen, ScreenTitle, Segmented } from "@/components/ui";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useKitchenTickets, useUpdateKitchenStatus, type KitchenTicket } from "@/hooks/useApiQueries";
import { ACTION_PERMISSIONS } from "@/lib/access";
import { resolveLocalizedError } from "@/lib/messages";
import { formatQuantity } from "@/lib/money";
import { OFFLINE_OPERATION_LABEL_KEYS } from "@/lib/offlineMessages";
import { classifySyncFailure } from "@/lib/syncErrors";
import { useAccess } from "@/providers/AccessProvider";
import { useNotificationStore } from "@/stores/notifications";
import { useOfflineStore } from "@/stores/offline";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

const NEXT_STATUS: Record<string, string | undefined> = {
  NEW: "ACCEPTED",
  ACCEPTED: "PREPARING",
  PREPARING: "READY",
  READY: "COMPLETED",
};

const ACTION_LABEL_KEYS: Record<string, string> = {
  ACCEPTED: "kitchen.actions.accept",
  PREPARING: "kitchen.actions.start",
  READY: "kitchen.actions.markReady",
  COMPLETED: "kitchen.actions.complete",
};

function normalizedStatus(status?: string): string {
  return String(status ?? "").toUpperCase();
}

function statusLabelKey(status?: string): string {
  return `kitchen.status.${normalizedStatus(status).toLowerCase()}`;
}

function stationLabelKey(station?: string): string {
  const key = normalizedStatus(station) as KitchenStation;
  return KITCHEN_STATION_LABEL_KEYS[key] ?? "kitchen.stations.main";
}

const ticketKeyExtractor = (ticket: KitchenTicket) => ticket.id;

/** Memoized ticket card; only its own ticket or handler changes re-render it. */
const TicketRow = memo(function TicketRow({
  ticket,
  elapsed,
  canAdvance,
  pending,
  onAdvance,
}: {
  ticket: KitchenTicket;
  elapsed: string;
  canAdvance: boolean;
  pending: boolean;
  onAdvance: (ticket: KitchenTicket) => void;
}) {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const next = NEXT_STATUS[normalizedStatus(ticket.status)];
  const handleAdvance = useCallback(() => onAdvance(ticket), [onAdvance, ticket]);

  return (
    <Card>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
          <Text style={{ color: colors.foreground, fontSize: 17, fontWeight: "700", flexShrink: 1 }}>
            {ticket.order?.orderNumber ?? ticket.orderId}
          </Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 4, flexShrink: 1 }}>
            {ticket.order?.table?.number ? `${t("common.labels.table")} ${ticket.order.table.number} · ` : ""}
            {t(stationLabelKey(ticket.station))}
          </Text>
        </View>
        <View style={{ alignItems: "flex-end", flexShrink: 1, minWidth: 0, gap: 6 }}>
          <Chip label={t(statusLabelKey(ticket.status))} tone="info" dot />
          <Text style={{ color: colors.warning, fontSize: 12, flexShrink: 1 }}>{elapsed}</Text>
        </View>
      </View>

      <View style={{ marginTop: 12 }}>
        {(ticket.order?.items ?? []).map((item, index) => {
          const menuItem = item.menuItem as { name?: string } | undefined;
          return (
            <Text
              key={String(item.id ?? index)}
              style={{ color: colors.foreground, marginBottom: 4, minWidth: 0 }}
              numberOfLines={2}
            >
              {formatQuantity(Number(item.quantity ?? 0), locale)} × {menuItem?.name ?? String(item.menuItemId ?? "")}
            </Text>
          );
        })}
      </View>

      {next ? (
        <Can allowed={canAdvance}>
          <View style={{ marginTop: 12 }}>
            <Button label={t(ACTION_LABEL_KEYS[next])} onPress={handleAdvance} disabled={pending} />
          </View>
        </Can>
      ) : null}
    </Card>
  );
});

export default function KitchenScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const { can } = useAccess();
  const canAdvance = can(ACTION_PERMISSIONS.advanceKitchen);
  const online = useOnlineStatus();
  const [station, setStation] = useState<KitchenStation | "ALL">("ALL");
  const [now, setNow] = useState(() => Date.now());
  const tickets = useKitchenTickets(station === "ALL" ? undefined : station);
  const update = useUpdateKitchenStatus();

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

  const advance = useCallback(async (ticket: KitchenTicket) => {
    if (!canAdvance) return;
    const next = NEXT_STATUS[normalizedStatus(ticket.status)];
    if (!next) return;
    if (online) {
      try {
        await update.mutateAsync({ ticketId: ticket.id, status: next });
        return;
      } catch (error) {
        // Validation/conflict responses are terminal: surface them instead of
        // queueing a mutation the server has already rejected.
        if (classifySyncFailure(error) === "terminal") {
          await useNotificationStore.getState().add({
            titleKey: "common.states.error",
            bodySegments: [{ text: resolveLocalizedError(locale, error, "api.errors.validationFailed") }],
            kind: "sync",
          });
          return;
        }
        // Transport/server failures are safe to queue below.
      }
    }
    try {
      await useOfflineStore.getState().enqueue(
        createOfflineOperation({
          type: "UPDATE_KITCHEN_STATUS",
          payload: { ticketId: ticket.id, status: next },
        }),
      );
      await useNotificationStore.getState().add({
        titleKey: "kitchen.announcements.statusChanged",
        titleParams: {
          order: ticket.order?.orderNumber ?? ticket.orderId,
          status: { key: statusLabelKey(next) },
        },
        ...(ticket.order?.orderNumber
          ? { bodySegments: [{ text: ticket.order.orderNumber }] }
          : {}),
        kind: "order",
      });
    } catch {
      await useNotificationStore.getState().add({
        titleKey: "notifications.syncFailed",
        bodyKey: OFFLINE_OPERATION_LABEL_KEYS.UPDATE_KITCHEN_STATUS,
        kind: "sync",
      });
    }
  }, [canAdvance, locale, online, update]);

  const handleAdvance = useCallback((ticket: KitchenTicket) => void advance(ticket), [advance]);
  const renderItem = useCallback<ListRenderItem<KitchenTicket>>(
    ({ item }) => (
      <TicketRow
        ticket={item}
        elapsed={t("kitchen.minutes", {
          count: Math.max(0, Math.floor((now - new Date(item.createdAt).getTime()) / 60000)),
        })}
        canAdvance={canAdvance}
        pending={update.isPending}
        onAdvance={handleAdvance}
      />
    ),
    [canAdvance, handleAdvance, now, t, update.isPending],
  );
  const ticketData = useMemo(() => tickets.data ?? [], [tickets.data]);
  const header = useMemo(
    () => (
      <>
        {tickets.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
        <ScreenTitle
          title={t("kitchen.title")}
          subtitle={t("kitchen.subtitle")}
          eyebrow={t("app.name")}
          icon={<MaterialCommunityIcons name="chef-hat" size={22} color={colors.primary} />}
        />
        <SyncBanner />
        <Segmented
          options={[
            { label: t("kitchen.all"), value: "ALL" as const },
            ...KITCHEN_STATIONS.map((value) => ({ label: t(KITCHEN_STATION_LABEL_KEYS[value]), value })),
          ]}
          value={station}
          onChange={setStation}
          variant="primary"
        />
        {tickets.isError ? (
          <ErrorState
            message={t("kitchen.errors.loadFailed")}
            description={t("common.states.offline")}
            retryLabel={t("common.actions.retry")}
            onRetry={() => void tickets.refetch()}
          />
        ) : null}
      </>
    ),
    [colors.primary, station, t, tickets],
  );
  const empty = useMemo(() => <EmptyState message={t("kitchen.empty")} />, [t]);
  const refreshControl = useMemo(
    () => <RefreshControl refreshing={tickets.isFetching} onRefresh={() => void tickets.refetch()} />,
    [tickets],
  );

  return (
    <Screen scroll={false}>
      <FlatList
        data={ticketData}
        keyExtractor={ticketKeyExtractor}
        renderItem={renderItem}
        initialNumToRender={10}
        windowSize={5}
        ListHeaderComponent={header}
        ListEmptyComponent={!tickets.isLoading && !tickets.isError ? empty : undefined}
        ListHeaderComponentStyle={{ flexGrow: 0 }}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </Screen>
  );
}
