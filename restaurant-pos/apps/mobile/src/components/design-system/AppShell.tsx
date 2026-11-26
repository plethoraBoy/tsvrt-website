import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { Tabs, type TabOption } from "./Chip";
import { EmptyState } from "./EmptyState";
import { LoadingDots } from "./primitives";

export interface AppHeaderProps {
  title: string;
  subtitle?: string | null;
  actions?: ReactNode;
  /** Clamped top inset supplied by useClampedSafeAreaInsets(). */
  topInset?: number;
}

/** Stable POS header with compact phone/tablet layout and no extra top band. */
export function AppHeader({ title, subtitle, actions, topInset = 0 }: AppHeaderProps) {
  return (
    <View
      accessibilityRole="header"
      className="shrink-0 border-b border-border bg-surface"
      style={{ paddingTop: topInset }}
    >
      <View
        className="w-full flex-row items-center justify-between gap-3 px-4 py-2 md:px-6"
        style={{ maxWidth: 1100, alignSelf: "center" }}
      >
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="text-title font-bold text-foreground" numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text className="text-caption text-muted-foreground" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {actions ? <View className="shrink-0 flex-row items-center gap-2">{actions}</View> : null}
      </View>
    </View>
  );
}

export interface AppTabBarProps<T extends string> {
  options: readonly TabOption<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  bottomInset?: number;
  label?: string;
}

/** Clamped, horizontally scrollable bottom navigation for the native shell. */
export function AppTabBar<T extends string>({
  options,
  value,
  onChange,
  bottomInset = 0,
  label = "Main navigation",
}: AppTabBarProps<T>) {
  return (
    <View
      className="shrink-0 border-t border-border bg-surface pt-2"
      style={{ paddingBottom: Math.max(bottomInset, 8) }}
    >
      <View style={{ maxWidth: 1100, alignSelf: "center", width: "100%" }}>
        <Tabs options={options} value={value as T} onChange={onChange} label={label} />
      </View>
    </View>
  );
}

export function AppCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <View className={`rounded-2xl border border-border bg-surface p-4 ${className}`}>{children}</View>;
}

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <View
      className="flex-1 items-center justify-center bg-background"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
    >
      <LoadingDots colorClass="bg-primary" />
    </View>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View className="flex-1 bg-background px-4">
      <EmptyState
        title={title}
        description={description}
        actionLabel={actionLabel}
        onAction={onAction}
        tone="danger"
      />
    </View>
  );
}
