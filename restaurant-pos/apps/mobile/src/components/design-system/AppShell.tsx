import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { EmptyState } from "./EmptyState";
import { LoadingDots, PressableScale } from "./primitives";

export interface AppHeaderProps {
  title: string;
  subtitle?: string | null;
  actions?: ReactNode;
  /** Clamped top inset supplied by useClampedSafeAreaInsets(). */
  topInset?: number;
}

/** Compact POS header: no extra top band, one strong title, small action cluster. */
export function AppHeader({ title, subtitle, actions, topInset = 0 }: AppHeaderProps) {
  return (
    <View
      accessibilityRole="header"
      className="shrink-0 border-b border-border bg-surface-raised"
      style={{ paddingTop: topInset }}
    >
      <View className="w-full max-w-[1100px] self-center flex-row items-center justify-between gap-3 px-4 py-2 md:px-6">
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

export interface FooterNavItem<T extends string> {
  key: T;
  label: string;
  icon: ReactNode;
}

export interface AppFooterNavProps<T extends string> {
  items: readonly FooterNavItem<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  bottomInset?: number;
  label?: string;
}

/**
 * Five-item mobile footer navigation. The selected item gets a top rule,
 * accent icon/label and a dot below the label; other items use muted tokens.
 */
export function AppFooterNav<T extends string>({
  items,
  value,
  onChange,
  bottomInset = 0,
  label = "Main navigation",
}: AppFooterNavProps<T>) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      className="shrink-0 border-t border-border bg-surface"
      style={{ paddingBottom: Math.max(bottomInset, 8) }}
    >
      <View className="w-full max-w-[1100px] flex-row self-center">
        {items.map((item) => {
          const selected = item.key === value;
          return (
            <PressableScale
              key={item.key}
              onPress={() => onChange(item.key)}
              haptic="selection"
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
              className="min-h-16 flex-1 items-center justify-center gap-1 px-1 pt-2"
            >
              {selected ? (
                <View className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />
              ) : null}
              <View className={selected ? "text-primary" : "text-muted-foreground"}>{item.icon}</View>
              <Text
                className={`text-caption ${selected ? "font-bold text-primary" : "font-medium text-muted-foreground"}`}
                numberOfLines={1}
              >
                {item.label}
              </Text>
              {selected ? <View className="h-1 w-1 rounded-full bg-primary" /> : null}
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

export function AppCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <View className={`rounded-2xl border border-border bg-surface p-4 shadow-sm ${className}`}>
      {children}
    </View>
  );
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
