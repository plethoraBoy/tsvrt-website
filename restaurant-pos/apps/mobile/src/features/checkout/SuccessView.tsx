import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { Locale } from "@restaurant-pos/configuration";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Badge, BottomSheet, Button } from "@/components/design-system";
import type { CheckoutPaymentMethod } from "@/lib/api/payments";
import { formatMoney } from "@/lib/money";
import { useAppTheme } from "@/providers/ThemeProvider";

export interface SuccessViewProps {
  offline: boolean;
  orderId: string;
  amountMinor: number;
  method: CheckoutPaymentMethod;
  changeMinor: number;
  locale: Locale;
  onDone: () => void;
}

/** Animated confirmation with a receipt affordance (no blocking overlay). */
export function SuccessView({
  offline,
  orderId,
  amountMinor,
  method,
  changeMinor,
  locale,
  onDone,
}: SuccessViewProps) {
  const { colors } = useAppTheme();
  const [receiptOpen, setReceiptOpen] = useState(false);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.back(1.6)) });
  }, [progress]);

  const checkStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.6 + 0.4 * progress.value }],
  }));

  return (
    <View className="min-h-0 flex-1 items-center justify-center gap-4 px-4 py-8" accessibilityRole="summary" accessibilityLabel={offline ? "Sale saved offline" : "Payment successful"}>
      <Animated.View
        style={checkStyle}
        className="h-20 w-20 items-center justify-center rounded-full bg-success"
        accessibilityRole="image"
        accessibilityLabel="Success checkmark"
      >
        <MaterialCommunityIcons name="check" size={44} color="#FFFFFF" />
      </Animated.View>

      <Text className="text-title font-bold text-foreground" accessibilityRole="header">
        {offline ? "Sale saved offline" : "Payment successful"}
      </Text>
      <Text className="max-w-md text-center text-body text-muted-foreground">
        {offline
          ? "This sale is queued on the device. It will sync automatically when the server is reachable."
          : "The order and payment were recorded. You can keep selling."}
      </Text>

      <View className="w-full max-w-md gap-2 rounded-xl border border-border bg-surface p-3">
        <View className="min-h-12 flex-row items-center justify-between gap-2" accessibilityRole="text" accessibilityLabel={`Order reference ${orderId}`}>
          <Text className="text-label text-muted-foreground">Order</Text>
          <Text className="text-label font-semibold text-foreground" numberOfLines={1}>
            {orderId}
          </Text>
        </View>
        <View className="min-h-12 flex-row items-center justify-between gap-2" accessibilityRole="text" accessibilityLabel={`Amount paid ${formatMoney(amountMinor, locale)}`}>
          <Text className="text-label text-muted-foreground">Paid</Text>
          <Text className="text-label font-bold tabular-nums text-foreground">{formatMoney(amountMinor, locale)}</Text>
        </View>
        <View className="min-h-12 flex-row items-center justify-between gap-2" accessibilityRole="text" accessibilityLabel={`Payment method ${method}`}>
          <Text className="text-label text-muted-foreground">Method</Text>
          <Badge label={method} tone="primary" />
        </View>
        {method === "CASH" && changeMinor > 0 ? (
          <View className="min-h-12 flex-row items-center justify-between gap-2" accessibilityRole="text" accessibilityLabel={`Change due ${formatMoney(changeMinor, locale)}`}>
            <Text className="text-label text-muted-foreground">Change</Text>
            <Text className="text-label font-semibold tabular-nums text-success">{formatMoney(changeMinor, locale)}</Text>
          </View>
        ) : null}
      </View>

      <View className="w-full max-w-md flex-row gap-2">
        <View className="min-w-32 flex-1">
          <Button label="View receipt" variant="outline" onPress={() => setReceiptOpen(true)} accessibilityLabel="View receipt" />
        </View>
        <View className="min-w-32 flex-1">
          <Button label="Done" onPress={onDone} accessibilityLabel="Finish checkout" />
        </View>
      </View>

      <BottomSheet
        visible={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        title="Receipt"
        snapPoints={["45%"]}
        accessibilityLabel="Receipt sheet"
      >
        <View className="gap-1" accessibilityRole="text" accessibilityLabel={`Receipt for order ${orderId}`}>
          <Text className="text-body text-foreground">Order reference: {orderId}</Text>
          <Text className="text-body text-foreground">Amount: {formatMoney(amountMinor, locale)}</Text>
          <Text className="text-body text-foreground">Method: {method}</Text>
          <Text className="text-caption text-muted-foreground">
            Print and share options are available from the Orders screen once the sale is synced.
          </Text>
        </View>
      </BottomSheet>

      <View className="min-h-12 w-full max-w-md items-center justify-center" accessibilityRole="text">
        <MaterialCommunityIcons name="shield-check-outline" size={18} color={colors.mutedForeground} />
      </View>
    </View>
  );
}
