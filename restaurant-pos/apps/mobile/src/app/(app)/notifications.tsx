import { MaterialCommunityIcons } from "@expo/vector-icons";
import { formatDateTime } from "@restaurant-pos/shared";
import { Text, useWindowDimensions, View } from "react-native";
import { Button, Card, Chip, EmptyState, Screen, ScreenTitle } from "@/components/ui";
import {
  resolveNotificationBody,
  resolveNotificationTitle,
} from "@/lib/notificationText";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useNotificationStore, type NotificationKind } from "@/stores/notifications";

const KIND_LABEL_KEYS: Record<NotificationKind, string> = {
  order: "notifications.kinds.order",
  payment: "notifications.kinds.payment",
  sync: "notifications.kinds.sync",
  stock: "notifications.kinds.stock",
  info: "notifications.kinds.info",
};

const KIND_TONES: Record<NotificationKind, "neutral" | "success" | "warning" | "danger" | "info"> = {
  order: "info",
  payment: "success",
  sync: "info",
  stock: "warning",
  info: "neutral",
};

export default function NotificationsScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const notifications = useNotificationStore();
  const { width } = useWindowDimensions();
  const compactHeader = width < 420;

  const headerActions = (
    <>
      <Button
        label={t("notifications.markAllRead")}
        variant="ghost"
        size="sm"
        onPress={() => void notifications.markAllRead()}
      />
      <Button
        label={t("notifications.clear")}
        variant="ghost"
        size="sm"
        onPress={() => void notifications.clear()}
      />
    </>
  );

  return (
    <Screen>
      <ScreenTitle
        title={t("app.shell.notifications")}
        subtitle={t("app.tagline")}
        eyebrow={t("app.name")}
        icon={<MaterialCommunityIcons name="bell-outline" size={22} color={colors.primary} />}
        action={
          compactHeader ? undefined : (
            <View style={{ flexDirection: "row", gap: 8 }}>{headerActions}</View>
          )
        }
      />

      {compactHeader ? (
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>{headerActions}</View>
      ) : null}

      {notifications.items.length === 0 ? <EmptyState message={t("common.states.empty")} /> : null}
      {notifications.items.map((item) => (
        <Card
          key={item.id}
          onPress={() => void notifications.markRead(item.id)}
          style={{ borderLeftWidth: 3, borderLeftColor: item.read ? colors.border : colors.primary }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, minWidth: 0 }}>
            <Text
              style={{ color: colors.foreground, fontWeight: "700", flexShrink: 1, minWidth: 0 }}
              numberOfLines={2}
            >
              {resolveNotificationTitle(item, locale)}
            </Text>
            <Chip
              label={t(KIND_LABEL_KEYS[item.kind])}
              tone={KIND_TONES[item.kind]}
              style={{ flexShrink: 0 }}
            />
          </View>
          {resolveNotificationBody(item, locale) ? (
            <Text style={{ color: colors.mutedForeground, marginTop: 4 }}>
              {resolveNotificationBody(item, locale)}
            </Text>
          ) : null}
          <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 8 }}>
            {formatDateTime(item.createdAt, locale)}
          </Text>
        </Card>
      ))}
    </Screen>
  );
}
