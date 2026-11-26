import { MaterialCommunityIcons } from "@expo/vector-icons";
import { formatDateTime } from "@restaurant-pos/shared";
import { memo } from "react";
import { Text, View } from "react-native";
import { Badge, PressableScale } from "@/components/design-system";
import { formatMoney } from "@/lib/money";
import type { PosOrderRow } from "@/lib/api/orders";
import { useLocale } from "@/providers/LocaleProvider";
import { statusLabel, statusTone } from "./hooks";

export interface OrderRowProps {
  order: PosOrderRow;
  onPress: (order: PosOrderRow) => void;
}

/** One memoized order row; 48dp minimum target and tabular money. */
export const OrderRow = memo(function OrderRow({ order, onPress }: OrderRowProps) {
  const { locale } = useLocale();
  return (
    <PressableScale
      onPress={() => onPress(order)}
      accessibilityRole="button"
      accessibilityLabel={`${order.orderNumber}, ${statusLabel(order.status)}, ${formatMoney(order.totalMinor, locale)}`}
      className="min-h-12 w-full gap-2 rounded-2xl border border-border bg-surface p-3 shadow-sm hover:bg-muted active:bg-muted focus:border-ring"
    >
      <View className="w-full flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-card-title font-bold text-foreground" numberOfLines={1}>
            {order.orderNumber}
          </Text>
          <Text className="text-caption text-muted-foreground" numberOfLines={1}>
            {order.tableNumber ? `Table ${order.tableNumber} · ` : ""}
            {order.createdAt ? formatDateTime(order.createdAt, locale) : "Just now"}
          </Text>
        </View>
        <View className="min-w-0 items-end gap-1">
          <Text className="text-price font-bold tabular-nums text-foreground" numberOfLines={1}>
            {formatMoney(order.totalMinor, locale)}
          </Text>
          <Badge label={statusLabel(order.status)} tone={statusTone(order.status)} dot />
        </View>
      </View>
      <View className="w-full flex-row items-center justify-between gap-2">
        <Text className="text-caption text-muted-foreground" numberOfLines={1}>
          {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
          {order.customerName ? ` · ${order.customerName}` : ""}
        </Text>
        {order.refundedMinor > 0 ? (
          <View className="flex-row items-center gap-1">
            <MaterialCommunityIcons name="rotate-left" size={14} color="#d97706" />
            <Text className="text-caption font-semibold tabular-nums text-warning">
              {formatMoney(order.refundedMinor, locale)} refunded
            </Text>
          </View>
        ) : null}
      </View>
    </PressableScale>
  );
});
