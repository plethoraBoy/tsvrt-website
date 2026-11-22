import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import { useAuth } from "@/providers/AuthProvider";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

export default function AppTabLayout() {
  const { authenticated } = useAuth();
  const t = useT();
  const { colors } = useAppTheme();

  if (!authenticated) return <Redirect href="/sign-in" />;

  const screenOptions = {
    headerShown: false,
    tabBarStyle: {
      backgroundColor: colors.card,
      borderTopColor: colors.border,
      height: 62,
      paddingBottom: 6,
      paddingTop: 4,
    },
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.mutedForeground,
    tabBarLabelStyle: { fontSize: 11, fontWeight: "600" as const },
  };

  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen
        name="dashboard"
        options={{
          title: t("nav.dashboard"),
          tabBarLabel: t("nav.dashboard"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="view-dashboard" size={size} color={typeof color === "string" ? color : colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="pos"
        options={{
          title: t("nav.pos"),
          tabBarLabel: t("nav.posShort"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="point-of-sale" size={size} color={typeof color === "string" ? color : colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: t("nav.orders"),
          tabBarLabel: t("nav.orders"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="clipboard-list" size={size} color={typeof color === "string" ? color : colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="kitchen"
        options={{
          title: t("nav.kitchen"),
          tabBarLabel: t("nav.kitchenShort"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="chef-hat" size={size} color={typeof color === "string" ? color : colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t("app.shell.more"),
          tabBarLabel: t("app.shell.more"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="dots-horizontal" size={size} color={typeof color === "string" ? color : colors.primary} />
          ),
        }}
      />
      <Tabs.Screen name="menu" options={{ href: null, title: t("nav.menu") }} />
      <Tabs.Screen name="tables" options={{ href: null, title: t("nav.tables") }} />
      <Tabs.Screen name="customers" options={{ href: null, title: t("nav.customers") }} />
      <Tabs.Screen name="inventory" options={{ href: null, title: t("nav.inventory") }} />
      <Tabs.Screen name="staff" options={{ href: null, title: t("nav.staff") }} />
      <Tabs.Screen name="notifications" options={{ href: null, title: t("app.shell.notifications") }} />
      <Tabs.Screen name="settings" options={{ href: null, title: t("nav.settings") }} />
      <Tabs.Screen name="order-detail" options={{ href: null, title: t("orders.details") }} />
    </Tabs>
  );
}
