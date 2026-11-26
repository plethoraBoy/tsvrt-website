import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { Locale } from "@restaurant-pos/configuration";
import { memo } from "react";
import { Text, View } from "react-native";
import { Badge, PressableScale } from "@/components/design-system";
import { formatMoney } from "@/lib/money";

export interface CartSummaryBarProps {
  itemCount: number;
  totalMinor: number;
  held: boolean;
  locale: Locale;
  /** Phones open the cart sheet; tablets can focus the always-visible panel. */
  onPress: () => void;
}

/** Sticky floating total: always reachable, never a blocking overlay. */
export const CartSummaryBar = memo(function CartSummaryBar({
  itemCount,
  totalMinor,
  held,
  locale,
  onPress,
}: CartSummaryBarProps) {
  return (
    <View
      className="absolute inset-x-4 bottom-safe z-20 flex-row items-center gap-3 rounded-2xl border border-border bg-surface px-3 py-2 shadow-lg"
      accessibilityRole="summary"
      accessibilityLabel={`Cart summary, ${itemCount} items, total ${formatMoney(totalMinor, locale)}`}
    >
      <PressableScale
        onPress={onPress}
        haptic="selection"
        accessibilityRole="button"
        accessibilityLabel={`View cart, ${itemCount} items, total ${formatMoney(totalMinor, locale)}`}
        className="min-h-12 min-w-12 items-center justify-center rounded-xl bg-primary"
      >
        <MaterialCommunityIcons name="cart-outline" size={22} color="#FFFFFF" />
      </PressableScale>
      <View className="min-w-0 flex-1">
        <View className="flex-row items-center gap-2">
          <Text className="text-label font-semibold text-foreground">Cart</Text>
          <Badge label={itemCount} tone="primary" accessibilityLabel={`${itemCount} items`} />
          {held ? <Badge label="Held" tone="warning" accessibilityLabel="Bill held" /> : null}
        </View>
        <Text className="text-caption text-muted-foreground" numberOfLines={1}>
          Tap to review and manage the bill
        </Text>
      </View>
      <Text className="text-price font-bold tabular-nums text-foreground" accessibilityRole="text">
        {formatMoney(totalMinor, locale)}
      </Text>
    </View>
  );
});
