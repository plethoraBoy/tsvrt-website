import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "@/providers/ThemeProvider";

interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function Screen({
  children,
  scroll = true,
  style,
  contentStyle,
  refreshing,
  onRefresh,
}: ScreenProps) {
  const { colors } = useAppTheme();
  const body = (
    <View style={[{ flex: 1, padding: 16, backgroundColor: colors.background }, style]}>
      {children}
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[{ flexGrow: 1 }, contentStyle]}
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} />
            ) : undefined
          }
          keyboardShouldPersistTaps="handled"
        >
          {body}
        </ScrollView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const { colors, radii } = useAppTheme();
  const cardStyle = [
    styles.card,
    { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radii.lg },
    style,
  ];
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={cardStyle}>
        {children}
      </Pressable>
    );
  }
  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { padding: 14, borderWidth: 1, marginBottom: 12 },
  titleRow: { flexDirection: "row", alignItems: "center", marginBottom: 16, gap: 12 },
  title: { fontSize: 22, fontWeight: "700" },
  subtitle: { fontSize: 13, marginTop: 4 },
});

export function ScreenTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.titleRow}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { color: colors.foreground }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  const { colors } = useAppTheme();
  return (
    <View style={sectionStyles.row}>
      <Text style={[sectionStyles.text, { color: colors.foreground }]}>{title}</Text>
      {action}
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  text: { fontSize: 16, fontWeight: "600" },
});

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  loading,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, radii } = useAppTheme();
  const background =
    variant === "primary"
      ? colors.primary
      : variant === "danger"
        ? colors.destructive
        : variant === "secondary"
          ? colors.secondary
          : "transparent";
  const foreground =
    variant === "primary" || variant === "danger" ? colors.primaryForeground : colors.foreground;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        buttonStyles.base,
        { backgroundColor: background, borderRadius: radii.md, opacity: disabled || pressed ? 0.65 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={foreground} />
      ) : (
        <Text style={[buttonStyles.label, { color: foreground }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const buttonStyles = StyleSheet.create({
  base: { minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  label: { fontSize: 15, fontWeight: "600" },
});

type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";

export function Badge({ label, tone = "neutral" }: { label: string; tone?: BadgeTone }) {
  const { colors, radii } = useAppTheme();
  const background =
    tone === "success"
      ? colors.success
      : tone === "warning"
        ? colors.warning
        : tone === "danger"
          ? colors.destructive
          : tone === "info"
            ? colors.info
            : colors.muted;
  return (
    <View style={{ backgroundColor: background, borderRadius: radii.sm, paddingHorizontal: 8, paddingVertical: 4 }}>
      <Text style={{ color: "#FFFFFF", fontSize: 11, fontWeight: "700" }}>{label}</Text>
    </View>
  );
}

export function EmptyState({ message }: { message: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={emptyStyles.wrap}>
      <Text style={[emptyStyles.text, { color: colors.mutedForeground }]}>{message}</Text>
    </View>
  );
}

const emptyStyles = StyleSheet.create({
  wrap: { paddingVertical: 40, alignItems: "center", justifyContent: "center" },
  text: { fontSize: 14, textAlign: "center" },
});

export function LoadingState() {
  const { colors } = useAppTheme();
  return (
    <View style={emptyStyles.wrap}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

export function SearchField({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}) {
  const { colors, radii } = useAppTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.mutedForeground}
      style={{
        height: 44,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radii.md,
        backgroundColor: colors.card,
        color: colors.foreground,
        paddingHorizontal: 12,
        marginBottom: 12,
      }}
    />
  );
}

export interface SegmentOption<T extends string> {
  label: string;
  value: T;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors, radii } = useAppTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: radii.sm,
                backgroundColor: selected ? colors.primary : colors.card,
                borderWidth: 1,
                borderColor: selected ? colors.primary : colors.border,
              }}
            >
              <Text
                style={{
                  color: selected ? colors.primaryForeground : colors.foreground,
                  fontSize: 13,
                  fontWeight: selected ? "700" : "500",
                }}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

export function KeyValue({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={keyValueStyles.row}>
      <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>{label}</Text>
      <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: "600" }}>{value}</Text>
    </View>
  );
}

const keyValueStyles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 5, gap: 16 },
});

export function StatCard({ label, value, tone }: { label: string; value: string; tone?: BadgeTone }) {
  const { colors, radii } = useAppTheme();
  const accent = tone === "success" ? colors.success : tone === "danger" ? colors.destructive : colors.primary;
  return (
    <Card style={{ flexGrow: 1, flexBasis: "45%", marginBottom: 10, borderLeftWidth: 3, borderLeftColor: accent, borderRadius: radii.lg }}>
      <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: colors.foreground, fontSize: 19, fontWeight: "700", marginTop: 6 }}>{value}</Text>
    </Card>
  );
}
