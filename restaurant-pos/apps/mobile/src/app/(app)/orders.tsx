import { MaterialCommunityIcons } from "@expo/vector-icons";
import { formatDateTime } from "@restaurant-pos/shared";
import { ORDER_STATUSES, type OrderStatus } from "@restaurant-pos/types";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SyncBanner } from "@/components/SyncBanner";
import { Card, Chip, EmptyState, ErrorState, LoadingState, ScreenTitle, Segmented } from "@/components/ui";
import { useOrders } from "@/hooks/useApiQueries";
import { formatMoney } from "@/lib/money";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useLocalOrdersStore } from "@/stores/localOrders";

interface OrderRow {
  id: string;
  orderNumber: string;
  totalMinor: number;
  status: OrderStatus;
  createdAt: string;
  tableNumber?: string;
  synced: boolean;
}

function statusTone(status: OrderStatus): "success" | "warning" | "danger" | "info" | "neutral" {
  if (status === "COMPLETED" || status === "SERVED") return "success";
  if (status === "PENDING" || status === "ACCEPTED") return "warning";
  if (status === "CANCELLED") return "danger";
  if (status === "READY") return "info";
  return "neutral";
}

export default function OrdersScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus | "ALL">("ALL");
  const cached = useLocalOrdersStore((state) => state.orders);
  const query = useOrders(status === "ALL" ? undefined : status);

  const rows = useMemo<OrderRow[]>(() => {
    const server: OrderRow[] = (query.data ?? []).map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      totalMinor: Math.round(Number(order.total) * 100),
      status: order.status,
      createdAt: order.createdAt,
      tableNumber: order.table?.number ?? undefined,
      synced: true,
    }));
    const pending: OrderRow[] = cached
      .filter((order) => !order.synced && !server.some((entry) => entry.id === order.id))
      .map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        totalMinor: order.totalMinor,
        status: order.status,
        createdAt: order.createdAt,
        synced: false,
      }));
    return [...pending, ...server];
  }, [query.data, cached]);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={rows}
        keyExtractor={(order) => order.id}
        initialNumToRender={12}
        windowSize={7}
        contentContainerStyle={{ flexGrow: 1, padding: 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={query.isFetching} onRefresh={() => void query.refetch()} />
        }
        ListHeaderComponent={
          <>
            <ScreenTitle
              title={t("orders.title")}
              subtitle={t("app.tagline")}
              eyebrow={t("app.name")}
              icon={<MaterialCommunityIcons name="receipt-outline" size={22} color={colors.primary} />}
            />
            <SyncBanner />
            <Segmented
              options={[
                { label: t("orders.all"), value: "ALL" as const },
                ...ORDER_STATUSES.map((value) => ({ label: t(`orders.statuses.${value}`), value })),
              ]}
              value={status}
              onChange={setStatus}
              variant="primary"
            />
            {query.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
            {query.isError ? (
              <ErrorState
                message={t("common.states.error")}
                description={t("common.states.offline")}
                retryLabel={t("common.actions.retry")}
                onRetry={() => void query.refetch()}
              />
            ) : null}
          </>
        }
        ListEmptyComponent={
          !query.isLoading && !query.isError && rows.length === 0 ? (
            <EmptyState message={t("orders.noOrders")} />
          ) : undefined
        }
        renderItem={({ item: order }) => (
          <Card
            onPress={() => router.push({ pathname: "/order-detail", params: { id: order.id } })}
            accessibilityLabel={`${order.orderNumber} · ${t(`orders.statuses.${order.status}`)}`}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <View style={{ flex: 1, flexShrink: 1, minWidth: 0 }}>
                <Text style={{ color: colors.foreground, fontSize: 16, fontWeight: "700", flexShrink: 1 }}>
                  {order.orderNumber}
                </Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 4, flexShrink: 1 }}>
                  {order.tableNumber ? `${t("common.labels.table")} ${order.tableNumber} · ` : ""}
                  {formatDateTime(order.createdAt, locale)}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end", flexShrink: 1, minWidth: 0, gap: 6 }}>
                <Text style={{ color: colors.foreground, fontWeight: "700", flexShrink: 1 }}>
                  {formatMoney(order.totalMinor, locale)}
                </Text>
                <Chip label={t(`orders.statuses.${order.status}`)} tone={statusTone(order.status)} dot />
                {!order.synced ? <Chip label={t("common.states.offline")} tone="warning" variant="solid" /> : null}
              </View>
            </View>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
