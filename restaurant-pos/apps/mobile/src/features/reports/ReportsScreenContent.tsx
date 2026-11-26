import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMemo, type ComponentProps } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Badge, EmptyState, Skeleton, SkeletonLine } from "@/components/design-system";
import { barPercent, buildShiftSummary } from "@/lib/api/reports";
import { friendlyApiMessage } from "@/lib/api/errors";
import { formatMoney, formatQuantity } from "@/lib/money";
import { useLocale } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { usePosDashboard, usePosSales } from "./hooks";
import { SimpleBarChart } from "./SimpleBarChart";

/** Today's sales, top items and shift summary with View-based charts. */
export function ReportsScreenContent() {
  const { colors } = useAppTheme();
  const { locale } = useLocale();
  const insets = useSafeAreaInsets();
  const dashboardQuery = usePosDashboard();
  const salesQuery = usePosSales();

  const dashboard = dashboardQuery.data;
  const sales = salesQuery.data;
  const shift = useMemo(
    () => (dashboard && sales ? buildShiftSummary(dashboard, sales) : null),
    [dashboard, sales],
  );
  const isLoading = dashboardQuery.isLoading || salesQuery.isLoading;
  const isError = dashboardQuery.isError || salesQuery.isError;
  const refetch = () => {
    void dashboardQuery.refetch();
    void salesQuery.refetch();
  };

  const cards = useMemo<
    { label: string; value: string; icon: ComponentProps<typeof MaterialCommunityIcons>["name"] }[]
  >(
    () => [
      { label: "Sales today", value: formatMoney(sales?.salesMinor ?? 0, locale), icon: "currency-inr" },
      { label: "Orders", value: String(sales?.orders ?? dashboard?.orders ?? 0), icon: "receipt-outline" },
      { label: "Avg order", value: formatMoney(sales?.averageMinor ?? 0, locale), icon: "chart-line" },
    ],
    [sales, dashboard, locale],
  );

  const topItemMax = sales?.topItems[0]?.revenueMinor ?? 0;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ gap: 16, padding: 16, paddingBottom: Math.max(insets.bottom, 16) + 16, flexGrow: 1 }}
      refreshControl={
        <RefreshControl refreshing={dashboardQuery.isFetching || salesQuery.isFetching} onRefresh={refetch} />
      }
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-section-title font-bold text-foreground">Reports</Text>
          <Text className="text-caption text-muted-foreground">Today · sales, top items and shift summary</Text>
        </View>
        <Badge label="Today" tone="primary" />
      </View>

      {isError ? (
        <EmptyState
          title="Couldn't load reports"
          description={
            friendlyApiMessage(dashboardQuery.error ?? salesQuery.error) +
            " Check that the server is online and your role has reports.view."
          }
          icon={<MaterialCommunityIcons name="alert-circle-outline" size={32} color={colors.warning} />}
          tone="warning"
          actionLabel="Try again"
          onAction={refetch}
        />
      ) : null}

      {isLoading ? (
        <View className="gap-3">
          {[0, 1, 2, 3].map((index) => (
            <View key={index} className="gap-2 rounded-2xl border border-border bg-surface p-4">
              <SkeletonLine width="60%" />
              <Skeleton height={88} className="rounded-xl" />
            </View>
          ))}
        </View>
      ) : !isError ? (
        <>
          <View className="flex-row flex-wrap gap-3">
            {cards.map((card) => (
              <View key={card.label} className="min-w-40 flex-1 gap-1 rounded-2xl border border-border bg-surface p-4">
                <View className="flex-row items-center gap-2">
                  <MaterialCommunityIcons name={card.icon} size={18} color={colors.primary} />
                  <Text className="text-caption text-muted-foreground">{card.label}</Text>
                </View>
                <Text className="text-price font-bold tabular-nums text-foreground" numberOfLines={1}>
                  {card.value}
                </Text>
              </View>
            ))}
          </View>

          <View className="gap-2">
            <Text className="text-title font-bold text-foreground">Sales by day</Text>
            <SimpleBarChart
              data={(sales?.byDay ?? []).map((entry) => ({
                label: entry.day.length > 10 ? entry.day.slice(5, 10) : entry.day,
                valueMinor: entry.valueMinor,
              }))}
              formatValue={(minor) => formatMoney(minor, locale)}
              emptyLabel="No sales recorded today"
            />
          </View>

          <View className="gap-2">
            <Text className="text-title font-bold text-foreground">Top items</Text>
            <View className="gap-2 rounded-2xl border border-border bg-surface p-4">
              {sales?.topItems.length ? (
                sales.topItems.map((item, index) => (
                  <View key={`${item.name}-${index}`} className="gap-1">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="min-w-0 flex-1 text-body text-foreground" numberOfLines={1}>
                        {item.name} · {formatQuantity(item.qty, locale)}
                      </Text>
                      <Text className="text-label font-semibold tabular-nums text-foreground">
                        {formatMoney(item.revenueMinor, locale)}
                      </Text>
                    </View>
                    <View className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <View
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${barPercent(item.revenueMinor, topItemMax)}%` }}
                      />
                    </View>
                  </View>
                ))
              ) : (
                <Text className="text-body text-muted-foreground">No items sold today yet.</Text>
              )}
            </View>
          </View>

          {shift ? (
            <View className="gap-2">
              <Text className="text-title font-bold text-foreground">Shift summary</Text>
              <View className="gap-2 rounded-2xl border border-border bg-surface p-4">
                <View className="flex-row justify-between gap-2">
                  <Text className="text-body text-muted-foreground">Net sales</Text>
                  <Text className="text-label font-bold tabular-nums text-foreground">
                    {formatMoney(shift.salesMinor, locale)}
                  </Text>
                </View>
                <View className="flex-row justify-between gap-2">
                  <Text className="text-body text-muted-foreground">Orders (done / pending / cancelled)</Text>
                  <Text className="text-label font-semibold tabular-nums text-foreground">
                    {shift.completed} / {shift.pending} / {shift.cancelled}
                  </Text>
                </View>
                <View className="h-px bg-border" />
                {[
                  { label: "Cash", value: shift.cashMinor },
                  { label: "Card", value: shift.cardMinor },
                  { label: "UPI", value: shift.upiMinor },
                  { label: "Other", value: shift.otherMinor },
                ].map((row) => (
                  <View key={row.label} className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-2">
                      <View className="h-2 w-2 rounded-full bg-primary" />
                      <Text className="text-body text-muted-foreground">{row.label}</Text>
                    </View>
                    <Text className="text-label font-semibold tabular-nums text-foreground">
                      {formatMoney(row.value, locale)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}
