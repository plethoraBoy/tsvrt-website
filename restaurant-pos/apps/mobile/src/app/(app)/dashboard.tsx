import { Text, View } from "react-native";
import { SyncBanner } from "@/components/SyncBanner";
import { Badge, Card, EmptyState, KeyValue, LoadingState, Screen, ScreenTitle, SectionTitle, StatCard } from "@/components/ui";
import { useDashboard } from "@/hooks/useApiQueries";
import { formatMoney } from "@/lib/money";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

export default function DashboardScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const { data, isLoading, isError, refetch, isFetching } = useDashboard();

  return (
    <Screen onRefresh={() => void refetch()} refreshing={isFetching}>
      <ScreenTitle title={t("dashboard.title")} subtitle={t("dashboard.subtitle")} />
      <SyncBanner />

      {isLoading ? <LoadingState /> : null}
      {isError ? (
        <Card>
          <Text style={{ color: colors.foreground }}>{t("common.states.error")}</Text>
          <View style={{ marginTop: 10 }}>
            <Badge label={t("common.states.offline")} tone="warning" />
          </View>
        </Card>
      ) : null}

      {data ? (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
            <StatCard label={t("dashboard.cards.revenue")} value={formatMoney(Math.round(data.totalSales * 100), locale)} />
            <StatCard label={t("dashboard.cards.orders")} value={String(data.totalOrders)} tone="info" />
            <StatCard label={t("dashboard.cards.pending")} value={String(data.pending)} tone="warning" />
            <StatCard label={t("dashboard.cards.completed")} value={String(data.completed)} tone="success" />
          </View>

          <SectionTitle title={t("dashboard.sections.topProducts")} />
          <Card>
            {data.bestSellers.length === 0 ? (
              <EmptyState message={t("dashboard.empty")} />
            ) : (
              data.bestSellers.map((item) => (
                <KeyValue key={item.name} label={item.name} value={`${item.qty} ${t("reports.labels.sold")}`} />
              ))
            )}
          </Card>

          <SectionTitle title={t("dashboard.sections.lowStock")} />
          <Card>
            {data.lowStock.length === 0 ? (
              <EmptyState message={t("dashboard.none")} />
            ) : (
              data.lowStock.map((item, index) => {
                const ingredient = item.ingredient as { name?: string } | undefined;
                return (
                  <KeyValue
                    key={String(item.id ?? index)}
                    label={ingredient?.name ?? String(item.name ?? t("common.labels.name"))}
                    value={String(item.quantity ?? "")}
                  />
                );
              })
            )}
          </Card>

          <SectionTitle title={t("dashboard.sections.transactions")} />
          <Card>
            {data.recent.length === 0 ? (
              <EmptyState message={t("dashboard.empty")} />
            ) : (
              data.recent.map((order) => (
                <View
                  key={order.id}
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  }}
                >
                  <View>
                    <Text style={{ color: colors.foreground, fontWeight: "600" }}>{order.orderNumber}</Text>
                    <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
                      {order.table?.number ? `${t("common.labels.table")} ${order.table.number} · ` : ""}
                      {new Date(order.createdAt).toLocaleTimeString(locale === "ta" ? "ta-IN" : "en-IN")}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 4 }}>
                    <Text style={{ color: colors.foreground, fontWeight: "700" }}>
                      {formatMoney(Math.round(Number(order.total) * 100), locale)}
                    </Text>
                    <Badge label={t(`orders.statuses.${order.status}`)} tone={order.status === "COMPLETED" ? "success" : "info"} />
                  </View>
                </View>
              ))
            )}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
