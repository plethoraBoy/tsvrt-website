import { createOfflineOperation } from "@restaurant-pos/business-logic";
import { KITCHEN_STATIONS, type KitchenStation } from "@restaurant-pos/types";
import { KITCHEN_STATION_LABEL_KEYS } from "@restaurant-pos/shared";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { SyncBanner } from "@/components/SyncBanner";
import { Button, Card, Chip, EmptyState, LoadingState, Screen, ScreenTitle, Segmented } from "@/components/ui";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useKitchenTickets, useUpdateKitchenStatus, type KitchenTicket } from "@/hooks/useApiQueries";
import { useNotificationStore } from "@/stores/notifications";
import { useOfflineStore } from "@/stores/offline";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

const NEXT_STATUS: Record<string, string | undefined> = {
  NEW: "ACCEPTED",
  ACCEPTED: "PREPARING",
  PREPARING: "READY",
  READY: "COMPLETED",
};

export default function KitchenScreen() {
  const t = useT();
  const { colors } = useAppTheme();
  const online = useOnlineStatus();
  const [station, setStation] = useState<KitchenStation | "ALL">("ALL");
  const [now, setNow] = useState(() => Date.now());
  const tickets = useKitchenTickets(station === "ALL" ? undefined : station);
  const update = useUpdateKitchenStatus();

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

  async function advance(ticket: KitchenTicket) {
    const next = NEXT_STATUS[ticket.status];
    if (!next) return;
    if (online) {
      try {
        await update.mutateAsync({ ticketId: ticket.id, status: next });
        return;
      } catch {
        // Queue below.
      }
    }
    await useOfflineStore.getState().enqueue(
      createOfflineOperation({
        type: "UPDATE_KITCHEN_STATUS",
        payload: { ticketId: ticket.id, status: next },
      }),
    );
    await useNotificationStore.getState().add({
      title: t("kitchen.status.accepted"),
      body: ticket.order?.orderNumber,
      kind: "order",
    });
  }

  function elapsed(createdAt: string): string {
    const minutes = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60000));
    return t("kitchen.minutes", { count: minutes });
  }

  return (
    <Screen onRefresh={() => void tickets.refetch()} refreshing={tickets.isFetching}>
      <ScreenTitle title={t("kitchen.title")} subtitle={t("kitchen.subtitle")} />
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

      {tickets.isLoading ? <LoadingState /> : null}
      {!tickets.isLoading && (tickets.data ?? []).length === 0 ? (
        <EmptyState message={t("kitchen.empty")} />
      ) : null}

      {(tickets.data ?? []).map((ticket) => {
        const next = NEXT_STATUS[ticket.status];
        return (
          <Card key={ticket.id}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
              <View>
                <Text style={{ color: colors.foreground, fontSize: 17, fontWeight: "700" }}>
                  {ticket.order?.orderNumber ?? ticket.orderId}
                </Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 4 }}>
                  {ticket.order?.table?.number ? `${t("common.labels.table")} ${ticket.order.table.number} · ` : ""}
                  {t(KITCHEN_STATION_LABEL_KEYS[ticket.station as KitchenStation] ?? "kitchen.stations.main")}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end", gap: 6 }}>
                <Chip label={t(`kitchen.status.${ticket.status.toLowerCase()}`)} tone="info" dot />
                <Text style={{ color: colors.warning, fontSize: 12 }}>{elapsed(ticket.createdAt)}</Text>
              </View>
            </View>

            <View style={{ marginTop: 12 }}>
              {(ticket.order?.items ?? []).map((item, index) => {
                const menuItem = item.menuItem as { name?: string } | undefined;
                return (
                  <Text key={String(item.id ?? index)} style={{ color: colors.foreground, marginBottom: 4 }}>
                    {String(item.quantity ?? "")} × {menuItem?.name ?? String(item.menuItemId ?? "")}
                  </Text>
                );
              })}
            </View>

            {next ? (
              <View style={{ marginTop: 12 }}>
                <Button
                  label={t(`kitchen.actions.${next === "ACCEPTED" ? "accept" : next === "PREPARING" ? "start" : next === "READY" ? "markReady" : "complete"}`)}
                  onPress={() => void advance(ticket)}
                  disabled={update.isPending}
                />
              </View>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}
