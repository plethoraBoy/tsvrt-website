import { MaterialCommunityIcons } from "@expo/vector-icons";
import { formatDateTime } from "@restaurant-pos/shared";
import { Text, View } from "react-native";
import { SyncBanner } from "@/components/SyncBanner";
import {
  Alert,
  Button,
  Card,
  Chip,
  EmptyState,
  KeyValue,
  LoadingState,
  Screen,
  ScreenTitle,
  SectionTitle,
  StatCard,
  TableRow,
} from "@/components/ui";
import { useDashboard } from "@/hooks/useApiQueries";
import { formatMoney, formatQuantity } from "@/lib/money";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

export default function DashboardScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const { data, isLoading, isError, refetch, isFetching } = useDashboard();

  return (
    <Screen onRefresh={() => void refetch()} refreshing={isFetching}>
      <ScreenTitle
        title={t("dashboard.title")}
        subtitle={t("dashboard.subtitle")}
        eyebrow={t("app.name")}
        icon={<MaterialCommunityIcons name="view-dashboard-outline" size={22} color={colors.primary} />}
      />
      <SyncBanner />

      {isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
      {isError ? (
        <Alert
          tone="danger"
          title={t("common.states.error")}
          description={t("common.states.offline")}
          action={
            <Button
              label={t("common.actions.retry")}
              variant="dangerSoft"
              size="sm"
              onPress={() => void refetch()}
              accessibilityLabel={t("common.actions.retry")}
            />
          }
        />
      ) : null}

      {data ? (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            <StatCard
              label={t("dashboard.cards.revenue")}
              value={formatMoney(Math.round(data.totalSales * 100), locale)}
            />
            <StatCard label={t("dashboard.cards.orders")} value={formatQuantity(data.totalOrders, locale)} tone="info" />
            <StatCard label={t("dashboard.cards.pending")} value={formatQuantity(data.pending, locale)} tone="warning" />
            <StatCard label={t("dashboard.cards.completed")} value={formatQuantity(data.completed, locale)} tone="success" />
          </View>

          <SectionTitle title={t("dashboard.sections.topProducts")} />
          <Card>
            {data.bestSellers.length === 0 ? (
              <EmptyState
                message={t("dashboard.empty")}
                icon={<MaterialCommunityIcons name="chart-line" size={24} color={colors.primary} />}
              />
            ) : (
              data.bestSellers.map((item) => (
                <KeyValue
                  key={item.name}
                  label={item.name}
                  value={`${formatQuantity(item.qty, locale)} ${t("reports.labels.sold")}`}
                />
              ))
            )}
          </Card>

          <SectionTitle title={t("dashboard.sections.lowStock")} />
          <Card>
            {data.lowStock.length === 0 ? (
              <EmptyState
                message={t("dashboard.none")}
                icon={<MaterialCommunityIcons name="check-circle-outline" size={24} color={colors.success} />}
              />
            ) : (
              data.lowStock.map((item, index) => {
                const ingredient = item.ingredient as { name?: string } | undefined;
                return (
                  <KeyValue
                    key={String(item.id ?? index)}
                    label={ingredient?.name ?? String(item.name ?? t("common.labels.name"))}
                    value={formatQuantity(Number(item.quantity ?? 0), locale)}
                  />
                );
              })
            )}
          </Card>

          <SectionTitle title={t("dashboard.sections.transactions")} />
          <Card>
            {data.recent.length === 0 ? (
              <EmptyState
                message={t("dashboard.empty")}
                icon={<MaterialCommunityIcons name="receipt-outline" size={24} color={colors.primary} />}
              />
            ) : (
              data.recent.map((order) => (
                <TableRow
                  key={order.id}
                  title={order.orderNumber}
                  description={
                    <>
                      {order.table?.number ? `${t("common.labels.table")} ${order.table.number} · ` : ""}
                      {formatDateTime(order.createdAt, locale, { timeStyle: "short" })}
                    </>
                  }
                  trailing={
                    <Text style={{ color: colors.foreground, fontWeight: "700" }}>
                      {formatMoney(Math.round(Number(order.total) * 100), locale)}
                    </Text>
                  }
                  accessory={
                    <Chip
                      label={t(`orders.statuses.${order.status}`)}
                      tone={order.status === "COMPLETED" ? "success" : "info"}
                    />
                  }
                />
              ))
            )}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
