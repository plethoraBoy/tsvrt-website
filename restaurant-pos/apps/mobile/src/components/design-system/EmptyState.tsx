import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { useAppTheme } from "@/providers/ThemeProvider";
import { Button } from "./Button";

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger";
}

/** Friendly empty/error state with an optional 48dp primary action. */
export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  tone = "neutral",
}: EmptyStateProps) {
  const { colors } = useAppTheme();
  const iconColor =
    tone === "success"
      ? colors.success
      : tone === "warning"
        ? colors.warning
        : tone === "danger"
          ? colors.destructive
          : colors.mutedForeground;
  return (
    <View
      className="min-h-12 flex-1 items-center justify-center gap-3 px-4 py-8"
      accessible
      accessibilityRole="summary"
      accessibilityLabel={description ? `${title}. ${description}` : title}
    >
      <View className="h-16 w-16 items-center justify-center rounded-full bg-muted">
        {icon ?? <MaterialCommunityIcons name="tag-outline" size={32} color={iconColor} />}
      </View>
      <Text className="text-center text-title font-bold text-foreground" numberOfLines={2}>
        {title}
      </Text>
      {description ? (
        <Text className="max-w-md text-center text-body text-muted-foreground" numberOfLines={4}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="outline" size="md" block />
      ) : null}
    </View>
  );
}
