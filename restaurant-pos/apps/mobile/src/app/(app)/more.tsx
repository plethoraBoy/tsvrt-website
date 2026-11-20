import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";
import { Card, Screen, ScreenTitle } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useNotificationStore } from "@/stores/notifications";

interface ModuleLink {
  route: "/menu" | "/tables" | "/customers" | "/inventory" | "/staff" | "/notifications" | "/settings";
  label: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
}

export default function MoreScreen() {
  const t = useT();
  const { localeDisplayName } = useLocale();
  const { colors, radii } = useAppTheme();
  const router = useRouter();
  const { user, offlineAccess, signOut } = useAuth();
  const unread = useNotificationStore((state) => state.items.filter((item) => !item.read).length);

  const links: ModuleLink[] = [
    { route: "/menu", label: t("nav.menu"), icon: "food" },
    { route: "/tables", label: t("nav.tables"), icon: "table-furniture" },
    { route: "/customers", label: t("nav.customers"), icon: "account-group" },
    { route: "/inventory", label: t("nav.inventory"), icon: "package-variant" },
    { route: "/staff", label: t("nav.staff"), icon: "account-tie" },
    { route: "/notifications", label: "Notifications", icon: "bell" },
    { route: "/settings", label: t("nav.settings"), icon: "cog" },
  ];

  return (
    <Screen>
      <ScreenTitle
        title={t("common.actions.viewAll")}
        subtitle={user ? `${user.name} · ${user.role}` : offlineAccess ? t("common.states.offline") : t("app.name")}
      />

      {links.map((link) => (
        <Pressable key={link.route} onPress={() => router.push(link.route)}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <MaterialCommunityIcons name={link.icon} size={24} color={colors.primary} />
            <Text style={{ color: colors.foreground, fontSize: 15, fontWeight: "600", flex: 1 }}>
              {link.label}
            </Text>
            {link.route === "/notifications" && unread > 0 ? (
              <View style={{ backgroundColor: colors.destructive, borderRadius: radii.sm, paddingHorizontal: 8, paddingVertical: 2 }}>
                <Text style={{ color: "#FFFFFF", fontSize: 11 }}>{unread}</Text>
              </View>
            ) : null}
            <Text style={{ color: colors.mutedForeground }}>›</Text>
          </Card>
        </Pressable>
      ))}

      <View style={{ marginTop: 12 }}>
        <Pressable onPress={() => void signOut()}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <MaterialCommunityIcons name="logout" size={24} color={colors.destructive} />
            <Text style={{ color: colors.destructive, fontSize: 15, fontWeight: "600" }}>
              {t("auth.signOut")}
            </Text>
          </Card>
        </Pressable>
      </View>
      <Text style={{ color: colors.mutedForeground, fontSize: 12, textAlign: "center", marginTop: 16 }}>
        {localeDisplayName} · {t("app.tagline")}
      </Text>
    </Screen>
  );
}
