import type { ReactNode } from "react";
import { StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { LoadingDots, PressableScale } from "./primitives";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  /** Full width on phone, auto width from tablet up. */
  block?: boolean;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-primary border-primary hover:bg-primary-hover active:bg-primary-hover focus:border-ring focus:ring-2 focus:ring-ring",
  secondary: "bg-muted border-border hover:bg-border active:bg-border focus:border-ring",
  outline: "bg-transparent border-border hover:bg-muted active:bg-muted focus:border-ring",
  ghost: "bg-transparent border-transparent hover:bg-muted active:bg-muted focus:border-ring",
  danger: "bg-danger border-danger hover:opacity-90 active:opacity-80 focus:border-ring",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-12 px-3 py-1.5 rounded-lg",
  md: "min-h-12 px-4 py-2 rounded-xl",
  lg: "min-h-14 px-6 py-3 rounded-xl",
};

const LABEL_COLORS: Record<ButtonVariant, string> = {
  primary: "text-primary-foreground",
  secondary: "text-foreground",
  outline: "text-foreground",
  ghost: "text-foreground",
  danger: "text-primary-foreground",
};

/** Primary action control with hover / press / focus / disabled / loading states. */
export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  iconLeft,
  iconRight,
  accessibilityLabel,
  testID,
  style,
  block = false,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <PressableScale
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      testID={testID}
      style={[styles.shadow, style]}
      haptic={variant === "danger" ? "warning" : "impact"}
      className={[
        "min-w-touch flex-row items-center justify-center border shadow-sm",
        "disabled:opacity-disabled disabled:shadow-none",
        VARIANTS[variant],
        SIZES[size],
        block ? "w-full md:w-auto" : "w-full sm:w-auto",
      ].join(" ")}
    >
      {loading ? (
        <>
          <Text className={`text-label font-semibold ${LABEL_COLORS[variant]}`}>{label}</Text>
          <LoadingDots colorClass={variant === "primary" || variant === "danger" ? "bg-primary-foreground" : "bg-foreground"} />
        </>
      ) : (
        <>
          {iconLeft}
          <Text className={`text-label font-semibold ${LABEL_COLORS[variant]}`} numberOfLines={1}>
            {label}
          </Text>
          {iconRight}
        </>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  shadow: { alignSelf: "stretch" },
});
