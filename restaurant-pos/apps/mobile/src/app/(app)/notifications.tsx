import { MaterialCommunityIcons } from "@expo/vector-icons";
import { formatDateTime } from "@restaurant-pos/shared";
import { memo, useCallback, useMemo } from "react";
import { FlatList, Text, useWindowDimensions, View, type ListRenderItem } from "react-native";
import { Button, Card, Chip, EmptyState, Screen, ScreenTitle } from "@/components/ui";
import {
  resolveNotificationBody,
  resolveNotificationTitle,
} from "@/lib/notificationText";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useNotificationStore, type AppNotification, type NotificationKind } from "@/stores/notifications";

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

const notificationKeyExtractor = (item: AppNotification) => item.id;

const NotificationRow = memo(function NotificationRow({
  item,
  onRead,
}: {
  item: AppNotification;
  onRead: (id: string) => void;
}) {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const handlePress = useCallback(() => onRead(item.id), [item.id, onRead]);
  const body = resolveNotificationBody(item, locale);
  return (
    <Card
      onPress={handlePress}
      style={{ borderLeftWidth: 3, borderLeftColor: item.read ? colors.border : colors.primary }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, minWidth: 0 }}>
        <Text style={{ color: colors.foreground, fontWeight: "700", flexShrink: 1, minWidth: 0 }} numberOfLines={2}>
          {resolveNotificationTitle(item, locale)}
        </Text>
        <Chip label={t(KIND_LABEL_KEYS[item.kind])} tone={KIND_TONES[item.kind]} style={{ flexShrink: 0 }} />
      </View>
      {body ? <Text style={{ color: colors.mutedForeground, marginTop: 4 }}>{body}</Text> : null}
      <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 8 }}>
        {formatDateTime(item.createdAt, locale)}
      </Text>
    </Card>
  );
});

export default function NotificationsScreen() {
  const t = useT();
  const { colors } = useAppTheme();
  const notifications = useNotificationStore();
  const markRead = useNotificationStore((state) => state.markRead);
  const { width } = useWindowDimensions();
  const compactHeader = width < 420;

  const headerActions = useMemo(
    () => (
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
    ),
    [notifications, t],
  );

  const items = useMemo(() => notifications.items, [notifications.items]);
  const handleRead = useCallback((id: string) => void markRead(id), [markRead]);
  const renderItem = useCallback<ListRenderItem<AppNotification>>(
    ({ item }) => <NotificationRow item={item} onRead={handleRead} />,
    [handleRead],
  );
  const header = useMemo(
    () => (
      <>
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
      </>
    ),
    [colors.primary, compactHeader, headerActions, t],
  );
  const empty = useMemo(() => <EmptyState message={t("common.states.empty")} />, [t]);

  return (
    <Screen scroll={false}>
      <FlatList
        data={items}
        keyExtractor={notificationKeyExtractor}
        renderItem={renderItem}
        initialNumToRender={10}
        windowSize={5}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </Screen>
  );
}
