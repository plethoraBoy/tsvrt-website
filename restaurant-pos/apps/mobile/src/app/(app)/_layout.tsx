import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Redirect, usePathname, useRouter } from "expo-router";
import { useCallback, useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { View } from "react-native";
import {
  AppFooterNav,
  AppHeader,
  Button,
  ConfirmationDialog,
  EmptyState,
  LoadingState,
  StatusBadge,
} from "@/components/design-system";
import { decisionTarget, decideRoute, type SessionStatus } from "@/features/auth/guard";
import { CartScreen } from "@/features/cart/CartScreen";
import { CustomersScreen } from "@/features/customers/CustomersScreen";
import { DashboardScreen } from "@/features/dashboard/DashboardScreen";
import { InventoryScreen } from "@/features/inventory/InventoryScreen";
import { KitchenScreen } from "@/features/kitchen/KitchenScreen";
import { OrdersScreenContent } from "@/features/orders/OrdersScreenContent";
import { ProfileScreen } from "@/features/profile/ProfileScreen";
import { ProductsScreenContent } from "@/features/products/ProductsScreenContent";
import { ReportsScreenContent } from "@/features/reports/ReportsScreenContent";
import { canUseScreen, type ScreenKey } from "@/features/settings/screenAccess";
import { SettingsScreenContent } from "@/features/settings/SettingsScreenContent";
import { ShiftScreenContent } from "@/features/shift/ShiftScreenContent";
import { TablesScreen } from "@/features/tables/TablesScreen";
import { useClampedSafeAreaInsets } from "@/hooks/useClampedSafeArea";
import { useAccess } from "@/providers/AccessProvider";
import { useResolvedPalette } from "@/theme/useResolvedPalette";
import { useSessionStore } from "@/store/session";
import PosScreen from "./pos";

interface TabDefinition {
  key: ScreenKey;
  label: string;
  /** URL for the tab. Tab changes are router navigations, not local state. */
  route: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
  title: string;
  description: string;
}

const TABS: readonly TabDefinition[] = [
  {
    key: "home",
    label: "Home",
    route: "/pos",
    icon: "home-outline",
    title: "Sell",
    description: "Build and pay for an order.",
  },
  {
    key: "cart",
    label: "Cart",
    route: "/cart",
    icon: "cart-outline",
    title: "Cart",
    description: "Review the current bill.",
  },
  {
    key: "products",
    label: "Products",
    route: "/products",
    icon: "view-grid-outline",
    title: "Products & stock",
    description: "Prices, ingredient stock and SKU lookup.",
  },
  {
    key: "profile",
    label: "Profile",
    route: "/profile",
    icon: "account-outline",
    title: "Profile",
    description: "Your account and POS modules.",
  },
  {
    key: "settings",
    label: "Settings",
    route: "/settings",
    icon: "tune-variant",
    title: "Settings",
    description: "Server, printer, theme and account.",
  },
];

function tabForRoute(pathname: string): TabDefinition | undefined {
  return TABS.find((tab) => tab.route === pathname);
}

/** URL-synced POS shell: the route decides the tab, Android back stays native. */
export default function AppShellLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const palette = useResolvedPalette();
  const safeArea = useClampedSafeAreaInsets();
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
  const [signOutOpen, setSignOutOpen] = useState(false);

  // Navigation is derived from backend grants only; unknown roles fail closed.
  const visibleTabs = useMemo(() => TABS.filter((tab) => canUseScreen(permissions, tab.key)), [permissions]);

  const routedTab = tabForRoute(pathname);
  const permittedRoute = routedTab && canUseScreen(permissions, routedTab.key) ? routedTab.key : undefined;
  // Detail routes (e.g. checkout) have no tab; fall back to the first permitted tab.
  const effectiveTab = visibleTabs.find((tab) => tab.key === permittedRoute) ?? visibleTabs[0];

  const handleTabChange = useCallback(
    (key: ScreenKey) => {
      const next = TABS.find((tab) => tab.key === key);
      if (!next || next.route === pathname) return;
      router.navigate(next.route as never);
    },
    [pathname, router],
  );

  const handleSignOut = useCallback(async () => {
    await signOut();
    router.replace("/login");
  }, [router, signOut]);

  const decision = decideRoute({ status: status as SessionStatus, configured, authenticated });
  if (decision === "loading" || !accessIsReady) {
    return <LoadingState label="Loading POS" />;
  }
  if (decision !== "app") return <Redirect href={decisionTarget(decision) as never} />;

  // Secondary routes are reached from Profile; the footer keeps Home selected.
  const secondaryScreens: Record<string, ReactNode> = {
    "/dashboard": <DashboardScreen />,
    "/orders": <OrdersScreenContent />,
    "/tables": <TablesScreen />,
    "/kitchen": <KitchenScreen />,
    "/customers": <CustomersScreen />,
    "/inventory": <InventoryScreen />,
    "/reports": <ReportsScreenContent />,
    "/shift": <ShiftScreenContent />,
    "/checkout": <PosScreen />,
  };

  const renderScreen = (key: ScreenKey | undefined) => {
    if (!routedTab) {
      const secondary = secondaryScreens[pathname];
      if (secondary) return secondary;
    }
    switch (key) {
      case "home":
        return <PosScreen />;
      case "cart":
        return <CartScreen />;
      case "products":
        return <ProductsScreenContent />;
      case "profile":
        return <ProfileScreen />;
      case "settings":
        return <SettingsScreenContent />;
      default:
        return (
          <View className="w-full max-w-[1100px] self-center">
            <EmptyState
              title="No screens available"
              description="Your account has no authorized modules. Ask an administrator to review your role."
              icon={<MaterialCommunityIcons name="lock-outline" size={40} color={palette.mutedForeground} />}
            />
          </View>
        );
    }
  };

  const connectionTone =
    connectionStatus === "online" ? "online" : connectionStatus === "unknown" ? "checking" : "offline";

  return (
    <View className="flex-1 bg-background">
      <AppHeader
        title={effectiveTab?.title ?? "Skyview POS"}
        subtitle={serverUrl ?? "Not connected"}
        topInset={safeArea.top}
        actions={
          <>
            <StatusBadge status={connectionTone} compact />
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

      <View className="min-h-0 w-full max-w-[1100px] flex-1 self-center">
        {renderScreen(effectiveTab?.key)}
      </View>

      <AppFooterNav
        items={visibleTabs.map((tab) => ({
          key: tab.key,
          label: tab.label,
          icon: (
            <MaterialCommunityIcons
              name={tab.icon}
              size={24}
              color={tab.key === effectiveTab?.key ? palette.primary : palette.mutedForeground}
            />
          ),
        }))}
        value={effectiveTab?.key}
        onChange={handleTabChange}
        bottomInset={safeArea.bottom}
      />

      <ConfirmationDialog
        visible={signOutOpen}
        title="Sign out?"
        description="You will need your PIN to sign back in."
        confirmLabel="Sign out"
        tone="danger"
        onCancel={() => setSignOutOpen(false)}
        onConfirm={() => {
          setSignOutOpen(false);
          void handleSignOut();
        }}
      />
    </View>
  );
}
