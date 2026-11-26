import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import { useMemo, useState, type ComponentProps } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Badge, Button, Chip, ConnectionBadge, EmptyState, LoadingDots } from "@/components/design-system";
import { decisionTarget, decideRoute, type SessionStatus } from "@/features/auth/guard";
import { canUseScreen, type ScreenKey } from "@/features/settings/screenAccess";
import { safeBottomInset, safeTopInset } from "@/lib/safeArea";
import { useAccess } from "@/providers/AccessProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useSessionStore } from "@/store/session";
import OrdersScreen from "./orders";
import PosScreen from "./pos";
import ProductsScreen from "./products";
import ReportsScreen from "./reports";
import SettingsScreen from "./settings";
import ShiftScreen from "./shift";

const TABS: readonly {
  key: ScreenKey;
  label: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
  title: string;
  description: string;
}[] = [
  { key: "sell", label: "Sell", icon: "cart-outline", title: "Sell", description: "Build and pay for an order." },
  { key: "orders", label: "Orders", icon: "receipt-outline", title: "Orders", description: "History, details and refunds." },
  { key: "products", label: "Products", icon: "silverware-fork-knife", title: "Products & stock", description: "Prices, ingredient stock and SKU lookup." },
  { key: "reports", label: "Reports", icon: "chart-bar", title: "Reports", description: "Today's sales and shift summary." },
  { key: "shift", label: "Shift", icon: "cash-register", title: "Shift", description: "Open, count and close shifts." },
  { key: "settings", label: "Settings", icon: "cog-outline", title: "Settings", description: "Server, printer, theme and account." },
];

/** Tablet-friendly POS shell wired to the five new screens plus Sell. */
export default function AppShellLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { permissions: legacyPermissions, ready: accessReady } = useAccess();
  const status = useSessionStore((state) => state.status);
  const configured = useSessionStore((state) => state.configured);
  const authenticated = useSessionStore((state) => state.authenticated);
  // PIN login stores grants in the new session store; the legacy AccessProvider
  // is only populated by the old password flow. Prefer the active session.
  const sessionPermissions = useSessionStore((state) => state.user?.permissions ?? null);
  const permissions = sessionPermissions ?? legacyPermissions;
  const accessIsReady = Boolean(sessionPermissions) || accessReady;
  const serverUrl = useSessionStore((state) => state.serverUrl);
  const connectionStatus = useSessionStore((state) => state.connectionStatus);
  const pendingSync = useSessionStore((state) => state.pendingSync);
  const signOut = useSessionStore((state) => state.signOut);
  const [active, setActive] = useState<ScreenKey>("sell");

  // Navigation is derived from backend grants only; unknown roles fail closed.
  const visibleTabs = useMemo(() => TABS.filter((tab) => canUseScreen(permissions, tab.key)), [permissions]);

  const decision = decideRoute({ status: status as SessionStatus, configured, authenticated });
  if (decision === "loading" || !accessIsReady) {
    return (
      <View className="flex-1 items-center justify-center bg-background" style={{ backgroundColor: colors.background }}>
        <LoadingDots colorClass="bg-primary" />
      </View>
    );
  }
  if (decision !== "app") return <Redirect href={decisionTarget(decision) as never} />;

  const effectiveTab = visibleTabs.find((tab) => tab.key === active) ?? visibleTabs[0];

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  const renderScreen = (key: ScreenKey | undefined) => {
    switch (key) {
      case "sell":
        return <PosScreen />;
      case "orders":
        return <OrdersScreen />;
      case "products":
        return <ProductsScreen />;
      case "reports":
        return <ReportsScreen />;
      case "shift":
        return <ShiftScreen />;
      case "settings":
        return <SettingsScreen />;
      default:
        return (
          <View style={{ maxWidth: 1100, alignSelf: "center" }}>
            <EmptyState
              title="No screens available"
              description="Your account has no authorized modules. Ask an administrator to review your role."
              icon={<MaterialCommunityIcons name="lock-outline" size={32} color={colors.mutedForeground} />}
            />
          </View>
        );
    }
  };

  return (
    <View className="flex-1 bg-background" style={{ backgroundColor: colors.background }}>
      <View
        className="border-b border-border bg-surface"
        style={{ paddingTop: safeTopInset(insets.top) + 8, paddingBottom: 8 }}
      >
        <View className="w-full flex-row items-center justify-between gap-3 px-4" style={{ maxWidth: 1100, alignSelf: "center" }}>
          <View className="min-w-0 flex-1 gap-1">
            <Text className="text-title font-bold text-foreground">Skyview POS</Text>
            <Text className="text-caption text-muted-foreground" numberOfLines={1}>
              {serverUrl ?? "Not connected"}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <ConnectionBadge compact online={connectionStatus === "online"} />
            <Badge
              label={`${pendingSync} pending`}
              tone={pendingSync > 0 ? "warning" : "neutral"}
              accessibilityLabel={`${pendingSync} changes pending sync`}
            />
            <Button label="Sign out" variant="ghost" size="sm" onPress={() => void handleSignOut()} />
          </View>
        </View>
      </View>

      <View className="flex-1" style={{ width: "100%", alignSelf: "center" }}>
        {renderScreen(effectiveTab?.key)}
      </View>

      <View
        className="border-t border-border bg-surface"
        style={{ paddingTop: 8, paddingBottom: Math.max(safeBottomInset(insets.bottom), 8) }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="w-full flex-row"
          contentContainerStyle={{ gap: 8, paddingHorizontal: 12, maxWidth: 1100, alignSelf: "center" }}
          accessibilityRole="tablist"
          accessibilityLabel="Main navigation"
        >
          {visibleTabs.map((tab) => (
            <View key={tab.key} style={{ minWidth: 112 }}>
              <Chip
                label={tab.label}
                selected={effectiveTab?.key === tab.key}
                onPress={() => setActive(tab.key)}
                icon={<MaterialCommunityIcons name={tab.icon} size={18} />}
                accessibilityLabel={`${tab.label} tab`}
                style={{ width: "100%" }}
              />
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}
