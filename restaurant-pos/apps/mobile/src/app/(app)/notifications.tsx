import { Text, View } from "react-native";
import { Button, Card, Chip, EmptyState, Screen, ScreenTitle } from "@/components/ui";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useNotificationStore } from "@/stores/notifications";

export default function NotificationsScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const notifications = useNotificationStore();

  return (
    <Screen>
      <ScreenTitle
        title="Notifications"
        subtitle={t("app.tagline")}
        action={
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button label={t("common.actions.save")} variant="ghost" onPress={() => void notifications.markAllRead()} />
            <Button label={t("common.actions.delete")} variant="ghost" onPress={() => void notifications.clear()} />
          </View>
        }
      />

      {notifications.items.length === 0 ? <EmptyState message={t("common.states.empty")} /> : null}
      {notifications.items.map((item) => (
        <Card
          key={item.id}
          onPress={() => void notifications.markAllRead()}
          style={{ borderLeftWidth: 3, borderLeftColor: item.read ? colors.border : colors.primary }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
            <Text style={{ color: colors.foreground, fontWeight: "700", flexShrink: 1 }}>
              {item.title}
            </Text>
            <Chip label={item.kind} tone={item.kind === "sync" ? "info" : "neutral"} />
          </View>
          {item.body ? <Text style={{ color: colors.mutedForeground, marginTop: 4 }}>{item.body}</Text> : null}
          <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 8 }}>
            {new Date(item.createdAt).toLocaleString(locale === "ta" ? "ta-IN" : "en-IN")}
          </Text>
        </Card>
      ))}
    </Screen>
  );
}
