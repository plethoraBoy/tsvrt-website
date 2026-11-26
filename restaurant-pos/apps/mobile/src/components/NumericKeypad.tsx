import { memo, useCallback } from "react";
import { Pressable, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { appendDecimal, appendDigit, backspace } from "@/lib/numericKeypad";

const BACKSPACE = "⌫";

type Key = string;

const DIGIT_ROWS: Key[][] = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
];

interface KeypadKeyProps {
  label: string;
  accessibilityLabel: string;
  onPress: (key: string) => void;
}

/** 48x48 minimum touch target; stable across both phone and tablet layouts. */
const KeypadKey = memo(function KeypadKey({ label, accessibilityLabel, onPress }: KeypadKeyProps) {
  const { colors, radii } = useAppTheme();
  const handlePress = useCallback(() => onPress(label), [label, onPress]);
  return (
    <Pressable
      onPress={handlePress}
      hitSlop={4}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        {
          minWidth: 48,
          minHeight: 48,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radii.sm,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: pressed ? colors.secondary : colors.card,
        },
      ]}
    >
      <Text style={{ color: colors.foreground, fontSize: 20, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
});

export interface NumericKeypadProps {
  /** Raw editable text (digits plus an optional decimal separator). */
  value: string;
  onChange: (value: string) => void;
  /** Show the decimal key. Defaults to true. */
  decimal?: boolean;
  /** Maximum number of digits accepted. */
  maxLength?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Reusable on-screen numeric keypad. The native decimal-pad TextInput stays
 * in place as a fallback; this component is an additional touch target for
 * quantity and amount entry.
 */
export function NumericKeypad({
  value,
  onChange,
  decimal = true,
  maxLength = 12,
  label,
  style,
}: NumericKeypadProps) {
  const t = useT();
  const handleKey = useCallback(
    (key: string) => {
      if (key === BACKSPACE) onChange(backspace(value));
      else if (key === ".") onChange(appendDecimal(value));
      else onChange(appendDigit(value, key, maxLength));
    },
    [maxLength, onChange, value],
  );

  const bottomRow = decimal ? [".", "0", "⌫"] : ["0", "0", "⌫"];
  // Integer mode keeps the grid aligned without a no-op decimal key.
  const rows = [...DIGIT_ROWS, bottomRow];

  return (
    <View
      accessible
      accessibilityRole="group"
      accessibilityLabel={label ?? t("common.labels.quantity")}
      style={[{ gap: 6, alignSelf: "flex-start" }, style]}
    >
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={{ flexDirection: "row", gap: 6 }}>
          {row.map((key, index) => {
            if (!decimal && rowIndex === rows.length - 1 && index === 0) return null;
            const isBackspace = key === "⌫";
            const resolved = isBackspace ? BACKSPACE : key;
            return (
              <KeypadKey
                key={resolved}
                label={isBackspace ? "⌫" : key}
                accessibilityLabel={
                  isBackspace ? t("common.actions.delete") : key === "." ? "." : key
                }
                onPress={handleKey}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}
