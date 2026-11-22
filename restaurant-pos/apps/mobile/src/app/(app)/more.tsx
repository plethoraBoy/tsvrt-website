import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import type { ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Avatar, Badge, Card, Chip, Screen, ScreenTitle, SectionTitle } from "@/components/ui";
import { formatQuantity } from "@/lib/money";
import { useAuth } from "@/providers/AuthProvider";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useNotificationStore } from "@/stores/notifications";

interface ModuleLink {
  route: "/menu" | "/tables" | "/customers" | "/inventory" | "/staff" | "/notifications" | "/settings";
  label: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
}

interface LinkGroup {
  title: string;
  links: ModuleLink[];
}

export default function MoreScreen() {
  const t = useT();
  const { locale, localeDisplayName } = useLocale();
  const { colors, radii } = useAppTheme();
  const router = useRouter();
  const { user, offlineAccess, signOut } = useAuth();
  const unread = useNotificationStore((state) => state.items.filter((item) => !item.read).length);

  const groups: LinkGroup[] = [
    {
      title: t("app.shell.quickActions"),
      links: [
        { route: "/menu", label: t("nav.menu"), icon: "food" },
        { route: "/tables", label: t("nav.tables"), icon: "table-furniture" },
        { route: "/customers", label: t("nav.customers"), icon: "account-group" },
        { route: "/inventory", label: t("nav.inventory"), icon: "package-variant" },
      ],
    },
    {
      title: t("settings.sections.profile"),
      links: [
        { route: "/staff", label: t("nav.staff"), icon: "account-tie" },
        { route: "/notifications", label: t("app.shell.notifications"), icon: "bell" },
        { route: "/settings", label: t("nav.settings"), icon: "cog-outline" },
      ],
    },
  ];

  return (
    <Screen>
      <ScreenTitle
        title={t("app.shell.more")}
        subtitle={
          user
            ? `${user.name} · ${user.role}`
            : offlineAccess
              ? t("common.states.offline")
              : t("app.tagline")
        }
        eyebrow={t("app.name")}
        icon={<MaterialCommunityIcons name="dots-horizontal" size={22} color={colors.primary} />}
        action={<Avatar name={user?.name ?? t("common.states.offline")} size={40} />}
      />

      {offlineAccess ? (
        <Badge
          label={t("common.states.offline")}
          tone="warning"
          variant="soft"
          style={{ alignSelf: "flex-start", marginBottom: 12 }}
        />
      ) : null}

      {groups.map((group) => (
        <View key={group.title} style={styles.group}>
          <SectionTitle title={group.title} />
          {group.links.map((link) => (
            <Card
              key={link.route}
              onPress={() => router.push(link.route)}
              accessibilityLabel={link.label}
              style={styles.linkCard}
            >
              <View
                style={[
                  styles.iconWrap,
                  { backgroundColor: colors.secondary, borderRadius: radii.md },
                ]}
              >
                <MaterialCommunityIcons name={link.icon} size={20} color={colors.primary} />
              </View>
              <Text style={[styles.linkLabel, { color: colors.foreground }]}>{link.label}</Text>
              {link.route === "/notifications" && unread > 0 ? (
                <Chip label={formatQuantity(unread, locale)} tone="danger" variant="solid" />
              ) : null}
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.mutedForeground} />
            </Card>
          ))}
        </View>
      ))}

      <Card
        onPress={() => void signOut()}
        accessibilityLabel={t("auth.signOut")}
        style={[styles.linkCard, { marginTop: 12 }]}
      >
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: colors.secondary, borderRadius: radii.md },
          ]}
        >
          <MaterialCommunityIcons name="logout" size={20} color={colors.destructive} />
        </View>
        <Text style={[styles.linkLabel, { color: colors.destructive }]}>{t("auth.signOut")}</Text>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.destructive} />
      </Card>

      <Text style={[styles.footer, { color: colors.mutedForeground }]}>
        {localeDisplayName} · {t("app.tagline")}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 8 },
  linkCard: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },
  iconWrap: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  linkLabel: { flex: 1, fontSize: 15, fontWeight: "600" },
  footer: { fontSize: 12, textAlign: "center", marginTop: 20, marginBottom: 8 },
});
