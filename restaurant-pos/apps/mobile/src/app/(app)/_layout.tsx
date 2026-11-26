import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import { useMemo, useState, type ComponentProps } from "react";
import { View } from "react-native";
import {
  AppHeader,
  AppTabBar,
  Button,
  ConfirmationDialog,
  ConnectionBadge,
  EmptyState,
  LoadingState,
  StatusBadge,
} from "@/components/design-system";
import { decisionTarget, decideRoute, type SessionStatus } from "@/features/auth/guard";
import { useClampedSafeAreaInsets } from "@/hooks/useClampedSafeArea";
import { canUseScreen, type ScreenKey } from "@/features/settings/screenAccess";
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
  const safeArea = useClampedSafeAreaInsets();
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
  const [signOutOpen, setSignOutOpen] = useState(false);

  // Navigation is derived from backend grants only; unknown roles fail closed.
  const visibleTabs = useMemo(() => TABS.filter((tab) => canUseScreen(permissions, tab.key)), [permissions]);

  const decision = decideRoute({ status: status as SessionStatus, configured, authenticated });
  if (decision === "loading" || !accessIsReady) {
    return <LoadingState label="Loading POS" />;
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
      <AppHeader
        title="Skyview POS"
        subtitle={serverUrl ?? "Not connected"}
        topInset={safeArea.top}
        actions={
          <>
            <ConnectionBadge compact online={connectionStatus === "online"} />
            <StatusBadge
              status={pendingSync > 0 ? "pending" : "synced"}
              label={`${pendingSync} pending`}
              compact
              accessibilityLabel={`${pendingSync} changes pending sync`}
            />
            <Button label="Sign out" variant="ghost" size="sm" onPress={() => setSignOutOpen(true)} />
          </>
        }
      />

      <View className="flex-1" style={{ width: "100%", alignSelf: "center" }}>
        {renderScreen(effectiveTab?.key)}
      </View>

      <AppTabBar
        options={visibleTabs.map((tab) => ({
          key: tab.key,
          label: tab.label,
          icon: <MaterialCommunityIcons name={tab.icon} size={18} />,
        }))}
        value={effectiveTab?.key}
        onChange={(key) => setActive(key)}
        bottomInset={safeArea.bottom}
      />

      <ConfirmationDialog
        visible={signOutOpen}
        title="Sign out?"
        description="You will need your PIN to sign back in."
        confirmLabel="Sign out"
        onCancel={() => setSignOutOpen(false)}
        onConfirm={() => {
          setSignOutOpen(false);
          void handleSignOut();
        }}
      />
    </View>
  );
}
