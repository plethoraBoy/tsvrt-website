import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Redirect, Tabs, usePathname } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MOBILE_MODULES, PRIMARY_TAB_ORDER, permissionForRoute } from "@/lib/access";
import { useAccess } from "@/providers/AccessProvider";
import { useAuth } from "@/providers/AuthProvider";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

const MAX_VISIBLE_TABS = 5;

function positionInPrimaryTabs(route: string): number {
  const index = (PRIMARY_TAB_ORDER as readonly string[]).indexOf(route);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

export default function AppTabLayout() {
  const { authenticated } = useAuth();
  const { can, ready, permissions } = useAccess();
  const pathname = usePathname();
  const t = useT();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  if (!authenticated) return <Redirect href="/sign-in" />;

  // Permissions come from the backend. While they are unknown we show a loader
  // instead of a navigation bar that might expose unauthorized modules.
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={{ marginTop: 12, color: colors.mutedForeground, fontSize: 14 }}>{t("common.states.loading")}</Text>
      </View>
    );
  }

  // Unknown grants are a hard denial, never an implicit allow.
  if (!permissions || permissions.length === 0) return <Redirect href="/access-denied" />;

  const required = permissionForRoute(pathname);
  if (required && !can(required)) return <Redirect href="/access-denied" />;

  const authorized = MOBILE_MODULES.filter((module) => can(module.permission)).sort(
    (a, b) => positionInPrimaryTabs(a.route) - positionInPrimaryTabs(b.route),
  );
  const visibleTabs = authorized.slice(0, MAX_VISIBLE_TABS);
  const visibleRoutes = new Set(visibleTabs.map((module) => module.route));

  const screenOptions = {
    headerShown: false,
    tabBarStyle: {
      backgroundColor: colors.card,
      borderTopColor: colors.border,
      borderTopWidth: 1,
      height: 58 + insets.bottom,
      paddingBottom: Math.max(insets.bottom, 6),
      paddingTop: 6,
      elevation: 8,
    },
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.mutedForeground,
    tabBarLabelStyle: { fontSize: 11, fontWeight: "600" as const, paddingBottom: 2 },
    tabBarItemStyle: { minHeight: 48 },
    tabBarHideOnKeyboard: true,
  };

  return (
    <Tabs screenOptions={screenOptions}>
      {visibleTabs.map((module) => (
        <Tabs.Screen
          key={module.route}
          name={module.route.slice(1)}
          options={{
            title: t(module.labelKey),
            tabBarLabel: t(module.shortLabelKey ?? module.labelKey),
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons
                name={module.icon as never}
                size={Math.min(size, 22)}
                color={typeof color === "string" ? color : colors.primary}
              />
            ),
          }}
        />
      ))}
      <Tabs.Screen
        name="more"
        options={{
          title: t("app.shell.more"),
          tabBarLabel: t("app.shell.more"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="dots-horizontal"
              size={Math.min(size, 22)}
              color={typeof color === "string" ? color : colors.primary}
            />
          ),
        }}
      />
      {/* Authorized-but-overflow modules stay routable from the More screen. */}
      {MOBILE_MODULES.filter((module) => !visibleRoutes.has(module.route)).map((module) => (
        <Tabs.Screen
          key={`hidden-${module.route}`}
          name={module.route.slice(1)}
          options={{ href: null, title: t(module.labelKey) }}
        />
      ))}
      <Tabs.Screen name="notifications" options={{ href: null, title: t("app.shell.notifications") }} />
      <Tabs.Screen name="order-detail" options={{ href: null, title: t("orders.details") }} />
    </Tabs>
  );
}
