import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { Locale } from "@restaurant-pos/configuration";
import { memo, useCallback } from "react";
import { Text, View } from "react-native";
import { Chip, Input, NumericKeypad, Tabs, type TabOption } from "@/components/design-system";
import {
  CHECKOUT_PAYMENT_METHODS,
  type CheckoutPaymentMethod,
} from "@/lib/api/payments";
import { formatMoney } from "@/lib/money";
import { useAppTheme } from "@/providers/ThemeProvider";

const METHOD_LABELS: Record<CheckoutPaymentMethod, string> = {
  CASH: "Cash",
  CARD: "Card",
  UPI: "UPI",
};

const METHOD_OPTIONS: readonly TabOption<CheckoutPaymentMethod>[] = CHECKOUT_PAYMENT_METHODS.map((method) => ({
  key: method,
  label: METHOD_LABELS[method],
  icon: (
    <MaterialCommunityIcons
      name={method === "CASH" ? "cash" : method === "CARD" ? "credit-card" : "qrcode"}
      size={18}
    />
  ),
}));

export interface PaymentPanelProps {
  method: CheckoutPaymentMethod;
  onMethodChange: (method: CheckoutPaymentMethod) => void;
  amountMinor: number;
  tenderText: string;
  onTenderTextChange: (text: string) => void;
  quickAmounts: readonly number[];
  changeMinor: number;
  locale: Locale;
  disabled?: boolean;
}

/** Method picker, cash entry and change display. All maths stays in minor units. */
export const PaymentPanel = memo(function PaymentPanel({
  method,
  onMethodChange,
  amountMinor,
  tenderText,
  onTenderTextChange,
  quickAmounts,
  changeMinor,
  locale,
  disabled = false,
}: PaymentPanelProps) {
  const { colors } = useAppTheme();
  const isCash = method === "CASH";
  const setAmount = useCallback((minor: number) => onTenderTextChange((minor / 100).toFixed(2)), [onTenderTextChange]);

  return (
    <View className="gap-3">
      <Tabs
        options={METHOD_OPTIONS}
        value={method}
        onChange={onMethodChange}
        label="Payment method"
      />

      {isCash ? (
        <View className="gap-3">
          <Input
            label="Cash received"
            value={tenderText}
            onChangeText={onTenderTextChange}
            placeholder="0.00"
            keyboardType="decimal-pad"
            editable={!disabled}
            accessibilityLabel="Cash received in rupees"
            helperText="Enter rupees; paise are stored as integer minor units."
          />
          <View className="flex-row flex-wrap gap-2" accessibilityRole="group" accessibilityLabel="Quick cash amounts">
            {quickAmounts.map((minor) => (
              <Chip
                key={minor}
                label={formatMoney(minor, locale)}
                onPress={() => setAmount(minor)}
                disabled={disabled}
                accessibilityLabel={`Set cash received to ${formatMoney(minor, locale)}`}
              />
            ))}
          </View>
          <NumericKeypad
            value={tenderText}
            onChange={onTenderTextChange}
            label="Cash received keypad"
          />
          <View
            className="min-h-12 flex-row items-center justify-between rounded-xl border border-border bg-surface px-3"
            accessibilityRole="text"
            accessibilityLabel={
              changeMinor >= 0
                ? `Change due ${formatMoney(changeMinor, locale)}`
                : `Need ${formatMoney(-changeMinor, locale)} more`
            }
          >
            <Text className="text-label text-muted-foreground">Change due</Text>
            <Text
              className={`text-label font-bold tabular-nums ${
                changeMinor < 0 ? "text-danger" : "text-success"
              }`}
            >
              {changeMinor < 0 ? `Need ${formatMoney(-changeMinor, locale)}` : formatMoney(changeMinor, locale)}
            </Text>
          </View>
        </View>
      ) : (
        <View
          className="min-h-12 flex-row items-center gap-2 rounded-xl border border-border bg-surface px-3"
          accessibilityRole="text"
          accessibilityLabel={`Pay ${formatMoney(amountMinor, locale)} by ${METHOD_LABELS[method]}`}
        >
          <MaterialCommunityIcons
            name={method === "CARD" ? "credit-card-outline" : "qrcode"}
            size={20}
            color={colors.mutedForeground}
          />
          <Text className="min-w-0 flex-1 text-label text-muted-foreground">
            {method === "CARD" ? "Collect the card payment on the terminal." : "Ask the customer to scan the UPI code."}
          </Text>
          <Text className="text-label font-bold tabular-nums text-foreground">{formatMoney(amountMinor, locale)}</Text>
        </View>
      )}

      <View
        className="min-h-12 rounded-xl border border-border bg-surface px-3 py-2"
        accessibilityRole="text"
        accessibilityLabel="Split payment note"
      >
        <Text className="text-caption text-muted-foreground">
          Split payments are available after settlement: this sale will expose the{" "}
          <Text className="font-semibold">/orders/:id/splits</Text> metadata for equal or custom splits. Capture one
          payment here; add split metadata later from Orders.
        </Text>
      </View>
    </View>
  );
});
