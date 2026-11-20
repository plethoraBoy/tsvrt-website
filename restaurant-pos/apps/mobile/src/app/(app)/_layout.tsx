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
    headerStyle: { backgroundColor: colors.card },
    headerTintColor: colors.foreground,
    tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.mutedForeground,
  };

  return (
    <Tabs screenOptions={screenOptions}>
      <Tabs.Screen
        name="dashboard"
        options={{
          title: t("nav.dashboard"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="view-dashboard" size={size} color={typeof color === "string" ? color : colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="pos"
        options={{
          title: t("nav.pos"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="point-of-sale" size={size} color={typeof color === "string" ? color : colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: t("nav.orders"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="clipboard-list" size={size} color={typeof color === "string" ? color : colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="kitchen"
        options={{
          title: t("nav.kitchen"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="chef-hat" size={size} color={typeof color === "string" ? color : colors.primary} />
          ),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t("common.actions.viewAll"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="dots-horizontal" size={size} color={typeof color === "string" ? color : colors.primary} />
          ),
        }}
      />
      <Tabs.Screen name="menu" options={{ href: null }} />
      <Tabs.Screen name="tables" options={{ href: null }} />
      <Tabs.Screen name="customers" options={{ href: null }} />
      <Tabs.Screen name="inventory" options={{ href: null }} />
      <Tabs.Screen name="staff" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="order-detail" options={{ href: null }} />
    </Tabs>
  );
}
