import { MaterialCommunityIcons } from "@expo/vector-icons";
import { FlashList, type ListRenderItem } from "@shopify/flash-list";
import { useCallback, useMemo, useState } from "react";
import { RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Badge,
  EmptyState,
  SearchBar,
  Skeleton,
  SkeletonRow,
  Tabs,
} from "@/components/design-system";
import { filterOrders, type PosOrderRow } from "@/lib/api/orders";
import { friendlyApiMessage } from "@/lib/api/errors";
import { useAppTheme } from "@/providers/ThemeProvider";
import { OrderDetailSheet } from "./OrderDetailSheet";
import { OrderRow } from "./OrderRow";
import { ORDER_FILTERS, usePosOrders } from "./hooks";

/** Orders history with server + local filters, virtualized rows and refunds. */
export function OrdersScreenContent() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [selected, setSelected] = useState<PosOrderRow | null>(null);
  const query = usePosOrders({ status, search });
  const { isError, error, refetch } = query;

  const orders = useMemo(
    () => filterOrders(query.data ?? [], { status, search }),
    [query.data, status, search],
  );

  const renderItem = useCallback<ListRenderItem<PosOrderRow>>(
    ({ item }) => <OrderRow order={item} onPress={setSelected} />,
    [],
  );
  const keyExtractor = useCallback((order: PosOrderRow) => order.id, []);

  const rows = useMemo(() => orders.map((order) => order), [orders]);
  const header = useMemo(
    () => (
      <View className="mb-3 gap-3">
        <View className="flex-row items-center justify-between gap-2">
          <View className="min-w-0 flex-1 gap-1">
            <Text className="text-section-title font-bold text-foreground">Orders</Text>
            <Text className="text-caption text-muted-foreground">History, refunds and returns</Text>
          </View>
          <Badge label={`${rows.length} shown`} tone="neutral" accessibilityLabel={`${rows.length} orders shown`} />
        </View>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search order, table or customer" />
        <Tabs options={ORDER_FILTERS} value={status} onChange={setStatus} label="Order status" />
      </View>
    ),
    [rows.length, search, status],
  );

  const emptyState = useMemo(
    () => (
      <EmptyState
        title={isError ? "Couldn't load orders" : "No orders found"}
        description={
          isError
            ? friendlyApiMessage(error)
            : search || status !== "ALL"
              ? "Try a different search or status filter."
              : "New sales will appear here as soon as they are placed."
        }
        icon={
          <MaterialCommunityIcons
            name={isError ? "wifi-off" : "receipt-outline"}
            size={32}
            color={colors.mutedForeground}
          />
        }
        tone={isError ? "warning" : "neutral"}
        actionLabel={isError ? "Try again" : undefined}
        onAction={isError ? () => void refetch() : undefined}
      />
    ),
    [isError, error, refetch, search, status, colors.mutedForeground],
  );

  return (
    <View className="flex-1 bg-background" style={{ paddingBottom: Math.max(insets.bottom, 8) }}>
      <FlashList
        data={rows}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        drawDistance={300}
        numColumns={1}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={query.isFetching} onRefresh={() => void query.refetch()} />}
        ListHeaderComponent={
          <>
            {header}
            {query.isLoading ? (
              <View className="gap-2" accessibilityRole="progressbar" accessibilityLabel="Loading orders">
                {[0, 1, 2, 3].map((index) => (
                  <View key={index} className="gap-2 rounded-2xl border border-border bg-surface p-3">
                    <View className="flex-row justify-between gap-3">
                      <Skeleton width="45%" height={18} />
                      <Skeleton width={72} height={18} />
                    </View>
                    <SkeletonRow />
                  </View>
                ))}
              </View>
            ) : null}
          </>
        }
        ListEmptyComponent={query.isLoading ? null : emptyState}
      />
      {/* Keep the detail sheet mounted so close animations can finish. */}
      <OrderDetailSheet key={selected?.id ?? "none"} order={selected} onClose={() => setSelected(null)} />
    </View>
  );
}
