import { createOfflineOperation } from "@restaurant-pos/business-logic";
import { TABLE_STATUSES, type TableStatus } from "@restaurant-pos/types";
import { useState } from "react";
import { Text, View } from "react-native";
import { SyncBanner } from "@/components/SyncBanner";
import { Badge, Button, Card, EmptyState, LoadingState, Screen, ScreenTitle, SectionTitle, Segmented } from "@/components/ui";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useFloors, useUpdateTableStatus } from "@/hooks/useApiQueries";
import { useNotificationStore } from "@/stores/notifications";
import { useOfflineStore } from "@/stores/offline";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

function tone(status: TableStatus): "success" | "warning" | "danger" | "info" | "neutral" {
  if (status === "AVAILABLE") return "success";
  if (status === "OCCUPIED") return "danger";
  if (status === "RESERVED") return "warning";
  return "info";
}

export default function TablesScreen() {
  const t = useT();
  const { colors } = useAppTheme();
  const online = useOnlineStatus();
  const floors = useFloors();
  const update = useUpdateTableStatus();
  const [filter, setFilter] = useState<TableStatus | "ALL">("ALL");

  async function changeStatus(tableId: string, status: TableStatus) {
    if (online) {
      try {
        await update.mutateAsync({ tableId, status });
        return;
      } catch {
        // Queue below.
      }
    }
    await useOfflineStore.getState().enqueue(
      createOfflineOperation({ type: "UPDATE_TABLE", payload: { tableId, status } }),
    );
    await useNotificationStore.getState().add({
      title: t("tables.title"),
      body: t(`tables.status.${status}`),
      kind: "info",
    });
  }

  return (
    <Screen onRefresh={() => void floors.refetch()} refreshing={floors.isFetching}>
      <ScreenTitle title={t("tables.title")} />
      <SyncBanner />
      <Segmented
        options={[
          { label: t("orders.all"), value: "ALL" as const },
          ...TABLE_STATUSES.map((value) => ({ label: t(`tables.status.${value}`), value })),
        ]}
        value={filter}
        onChange={setFilter}
      />

      {floors.isLoading ? <LoadingState /> : null}
      {(floors.data ?? []).map((floor) => {
        const tables = (floor.tables ?? []).filter((table) => filter === "ALL" || table.status === filter);
        if (tables.length === 0) return null;
        return (
          <View key={floor.id}>
            <SectionTitle title={floor.name} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {tables.map((table) => (
                <Card key={table.id} style={{ width: "47%", marginBottom: 8 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Text style={{ color: colors.foreground, fontWeight: "700", fontSize: 16 }}>
                      {t("tables.table", { number: table.number })}
                    </Text>
                    <Badge label={t(`tables.status.${table.status}`)} tone={tone(table.status)} />
                  </View>
                  <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 6 }}>
                    {t("tables.capacity", { count: table.capacity })}
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
                    {TABLE_STATUSES.filter((status) => status !== table.status).map((status) => (
                      <Button
                        key={status}
                        label={t(`tables.status.${status}`)}
                        variant="ghost"
                        onPress={() => void changeStatus(table.id, status)}
                      />
                    ))}
                  </View>
                </Card>
              ))}
            </View>
          </View>
        );
      })}
      {!floors.isLoading && (floors.data ?? []).length === 0 ? (
        <EmptyState message={t("common.states.empty")} />
      ) : null}
    </Screen>
  );
}
