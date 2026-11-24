import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  FlatList,
  Modal as RNModal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Button,
  Card,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Spinner,
  ControlField,
  Segmented,
  Tabs,
  type InputProps,
  type SegmentOption,
} from "@/components/ui";
import { BRAND, BrandLogo } from "@/components/BrandLogo";
import { useAppTheme } from "@/providers/ThemeProvider";

/* -------------------------------------------------------------------------- */
/* Small primitives                                                            */
/* -------------------------------------------------------------------------- */

export interface IconButtonProps {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A 44x44 minimum touch target for a single icon action. */
export function IconButton({ icon, label, onPress, disabled, size = 44, style, testID }: IconButtonProps) {
  const { colors, radii } = useAppTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      focusable={!disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPress={onPress}
      hitSlop={8}
      testID={testID}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          minWidth: 44,
          minHeight: 44,
          flexShrink: 0,
          borderRadius: radii.md,
          borderWidth: 1,
          borderColor: focused ? colors.ring : "transparent",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.secondary,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}

export type PasswordInputProps = Omit<InputProps, "secureTextEntry" | "endElement">;

/** The shared password field: secure by default with an accessible visibility toggle. */
export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const { colors } = useAppTheme();
  return (
    <Input
      {...props}
      secureTextEntry={!visible}
      endElement={
        <IconButton
          label={visible ? "Hide password" : "Show password"}
          onPress={() => setVisible((value) => !value)}
          style={{ backgroundColor: "transparent" }}
          icon={
            <MaterialCommunityIcons
              name={visible ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={colors.mutedForeground}
            />
          }
        />
      }
    />
  );
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = "Search",
  accessibilityLabel = "Search",
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
}) {
  const { colors } = useAppTheme();
  return (
    <Input
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      accessibilityLabel={accessibilityLabel}
      autoCorrect={false}
      startElement={<MaterialCommunityIcons name="magnify" size={19} color={colors.mutedForeground} />}
      endElement={
        value ? (
          <IconButton
            label="Clear search"
            onPress={() => onChangeText("")}
            style={{ backgroundColor: "transparent" }}
            icon={<MaterialCommunityIcons name="close" size={18} color={colors.mutedForeground} />}
          />
        ) : undefined
      }
    />
  );
}

/** Named aliases that keep one implementation for the common cases. */
export const Loading = LoadingState;
export const FormField = ControlField;
export const Modal = Dialog;
export const ToastButton = Button;

/* -------------------------------------------------------------------------- */
/* Navigation / overlays                                                       */
/* -------------------------------------------------------------------------- */

export interface HeaderAction {
  label: string;
  icon?: ReactNode;
  onPress: () => void;
}

export function Header({
  title,
  subtitle,
  onBack,
  actions = [],
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actions?: HeaderAction[];
}) {
  const { colors, radii, isDark } = useAppTheme();
  return (
    <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
      <View style={styles.headerLeading}>
        <BrandLogo variant="symbol" theme={isDark ? "dark" : "light"} width={24} />
        {onBack ? (
          <IconButton
            label="Go back"
            onPress={onBack}
            style={{ backgroundColor: colors.secondary, borderRadius: radii.md }}
            icon={<MaterialCommunityIcons name="arrow-left" size={20} color={colors.foreground} />}
          />
        ) : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.headerActions}>
        {actions.map((action) => (
          <IconButton
            key={action.label}
            label={action.label}
            onPress={action.onPress}
            style={{ backgroundColor: colors.secondary, borderRadius: radii.md }}
            icon={action.icon ?? <MaterialCommunityIcons name="dots-vertical" size={20} color={colors.foreground} />}
          />
        ))}
      </View>
    </View>
  );
}

export interface DrawerItem {
  key: string;
  label: string;
  icon?: ReactNode;
  onPress: () => void;
  active?: boolean;
}

/** Generic sidebar/drawer. Visibility of items is decided by the caller's RBAC checks. */
export function Drawer({
  visible,
  onClose,
  title,
  items,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  items: DrawerItem[];
}) {
  const { colors, radii, isDark } = useAppTheme();
  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.drawerBackdrop} onPress={onClose} accessibilityLabel="Close menu" />
      <SafeAreaView
        edges={["top", "bottom"]}
        style={[styles.drawerPanel, { backgroundColor: colors.card, borderRightColor: colors.border }]}
      >
        <View
          className="gap-2"
          style={[styles.drawerHeader, { borderBottomColor: colors.border }]}
        >
          <BrandLogo
            variant="symbol"
            theme={isDark ? "dark" : "light"}
            width={24}
            accessibilityLabel={BRAND.restaurantName}
          />
          <Text style={[styles.drawerTitle, { color: colors.foreground }]} numberOfLines={1}>
            {title}
          </Text>
          <IconButton
            label="Close menu"
            onPress={onClose}
            style={{ backgroundColor: colors.secondary, borderRadius: radii.md }}
            icon={<MaterialCommunityIcons name="close" size={20} color={colors.foreground} />}
          />
        </View>
        <FlatList
          data={items}
          keyExtractor={(item) => item.key}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.label}
              onPress={item.onPress}
              style={[
                styles.drawerItem,
                item.active && { backgroundColor: colors.secondary, borderRadius: radii.md },
              ]}
            >
              {item.icon}
              <Text style={[styles.drawerItemLabel, { color: colors.foreground }]} numberOfLines={2}>
                {item.label}
              </Text>
            </Pressable>
          )}
        />
      </SafeAreaView>
    </RNModal>
  );
}

export const Sidebar = Drawer;

export function ConfirmationDialog({
  visible,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive,
  loading,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      visible={visible}
      onClose={onClose}
      title={title}
      description={description}
      actions={
        <>
          <Button label={cancelLabel} variant="ghost" onPress={onClose} disabled={loading} style={{ flex: 1 }} />
          <Button
            label={confirmLabel}
            variant={destructive ? "danger" : "primary"}
            onPress={onConfirm}
            loading={loading}
            disabled={loading}
            style={{ flex: 1 }}
          />
        </>
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Data display                                                                */
/* -------------------------------------------------------------------------- */

export interface DataTableColumn<T> {
  key: string;
  title: string;
  width?: number;
  render: (row: T) => ReactNode;
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  emptyMessage = "No data available",
  style,
}: {
  data: readonly T[];
  columns: readonly DataTableColumn<T>[];
  keyExtractor: (row: T, index: number) => string;
  emptyMessage?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, radii } = useAppTheme();
  // Wide tables scroll horizontally inside their own container only, so the
  // surrounding screen never gains an horizontal scrollbar.
  const tableMinWidth = columns.reduce((sum, column) => sum + (column.width ?? 96), 0);

  return (
    <View style={[{ borderRadius: radii.md, overflow: "hidden" }, style]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View style={{ minWidth: tableMinWidth }}>
          <View style={[styles.tableHeader, { backgroundColor: colors.secondary }]}>
            {columns.map((column) => (
              <Text
                key={column.key}
                style={[
                  styles.tableHeaderCell,
                  { color: colors.mutedForeground },
                  column.width ? { width: column.width } : { flex: 1 },
                ]}
                numberOfLines={1}
              >
                {column.title}
              </Text>
            ))}
          </View>
          {data.length ? (
            data.map((item, index) => (
              <View key={keyExtractor(item, index)} style={[styles.tableRow, { borderBottomColor: colors.border }]}>
                {columns.map((column) => (
                  <View
                    key={column.key}
                    style={[styles.tableCell, column.width ? { width: column.width } : { flex: 1 }]}
                  >
                    {column.render(item)}
                  </View>
                ))}
              </View>
            ))
          ) : (
            <EmptyState message={emptyMessage} />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/** A permission-aware wrapper for hiding an action without disabling navigation logic. */
export function Can({
  allowed,
  children,
  fallback = null,
}: {
  allowed: boolean;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return <>{allowed ? children : fallback}</>;
}

/** Re-exported for screens that render several filter tabs from one source. */
export function FilterTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return <Segmented options={[...options]} value={value} onValueChange={onChange} />;
}

export { Tabs as TabBar };

/* -------------------------------------------------------------------------- */
/* Toast queue                                                                 */
/* -------------------------------------------------------------------------- */

type ToastTone = "success" | "error" | "info";
interface ToastMessage {
  id: number;
  message: string;
  tone: ToastTone;
}
interface ToastContextValue {
  show: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
const TOAST_DURATION_MS = 3200;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setMessages((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = nextId.current++;
      setMessages((current) => [...current.slice(-2), { id, message, tone }]);
    },
    [],
  );

  useEffect(() => {
    if (!messages.length) return;
    const timers = messages.map((toast) => setTimeout(() => dismiss(toast.id), TOAST_DURATION_MS));
    return () => timers.forEach(clearTimeout);
  }, [messages, dismiss]);

  const value = useMemo<ToastContextValue>(
    () => ({
      show,
      success: (message) => show(message, "success"),
      error: (message) => show(message, "error"),
    }),
    [show],
  );

  const { colors, radii } = useAppTheme();
  return (
    <ToastContext.Provider value={value}>
      {children}
      <View style={styles.toastContainer} pointerEvents="box-none">
        {messages.map((toast) => (
          <View
            key={toast.id}
            accessibilityRole="alert"
            style={[
              styles.toast,
              {
                backgroundColor: colors.card,
                borderColor: toast.tone === "error" ? colors.destructive : colors.border,
                borderRadius: radii.md,
              },
            ]}
          >
            <MaterialCommunityIcons
              name={toast.tone === "error" ? "alert-circle" : toast.tone === "success" ? "check-circle" : "information"}
              size={18}
              color={toast.tone === "error" ? colors.destructive : colors.primary}
            />
            <Text style={[styles.toastText, { color: colors.foreground }]} numberOfLines={3}>
              {toast.message}
            </Text>
          </View>
        ))}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast must be used inside ToastProvider");
  return value;
}

export function ScreenError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <ErrorState message={message} onRetry={onRetry} />;
}

export function InlineSpinner({ label }: { label?: string }) {
  return label ? <LoadingState label={label} /> : <Spinner />;
}

export function SummaryCard({
  title,
  children,
  style,
}: {
  title: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, radii } = useAppTheme();
  return (
    <Card style={[{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: radii.lg }, style]}>
      <Text style={[styles.summaryTitle, { color: colors.mutedForeground }]}>{title}</Text>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 56,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerLeading: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 10 },
  headerTitle: { fontSize: 17, fontWeight: "700" },
  headerSubtitle: { fontSize: 12, marginTop: 2 },
  headerActions: { flexDirection: "row", gap: 6, flexShrink: 0 },
  drawerBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(2,6,23,0.45)" },
  drawerPanel: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: "82%",
    maxWidth: 340,
    borderRightWidth: 1,
  },
  drawerHeader: {
    minHeight: 60,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  drawerTitle: { fontSize: 17, fontWeight: "700", flex: 1 },
  drawerItem: { minHeight: 52, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 12 },
  drawerItemLabel: { flex: 1, fontSize: 14, fontWeight: "600" },
  tableHeader: { flexDirection: "row", minHeight: 40, paddingHorizontal: 8, alignItems: "center" },
  tableHeaderCell: { fontSize: 12, fontWeight: "700", paddingHorizontal: 6 },
  tableRow: { flexDirection: "row", minHeight: 48, paddingHorizontal: 8, alignItems: "center" },
  tableCell: { minWidth: 0, paddingHorizontal: 6, justifyContent: "center" },
  toastContainer: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 16,
    gap: 8,
    alignItems: "center",
    zIndex: 1000,
  },
  toast: {
    maxWidth: 460,
    width: "100%",
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  toastText: { flex: 1, fontSize: 13, fontWeight: "600" },
  summaryTitle: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 8 },
});
