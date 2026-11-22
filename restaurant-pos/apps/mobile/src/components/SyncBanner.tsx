import { Pressable, Text, View } from "react-native";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useSync } from "@/providers/SyncProvider";

export function SyncBanner() {
  const online = useOnlineStatus();
  const { pending, syncing, syncNow } = useSync();
  const { colors, radii, isDark } = useAppTheme();
  const t = useT();

  if (online && pending === 0) return null;

  const background = online ? colors.secondary : colors.warning;
  const foreground = online ? colors.foreground : isDark ? colors.background : colors.primaryForeground;

  return (
    <Pressable
      onPress={() => void syncNow()}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: background,
        borderRadius: radii.md,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 12,
      }}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ color: foreground, fontWeight: "700", fontSize: 13 }}>
          {online ? t("offline.syncing", { count: pending }) : t("common.states.offline")}
        </Text>
        <Text style={{ color: foreground, fontSize: 11, opacity: 0.85 }}>
          {syncing ? t("common.states.syncing") : t("offline.pending", { count: pending })}
        </Text>
      </View>
      {online && pending > 0 ? (
        <Text style={{ color: foreground, fontWeight: "700", marginLeft: 8 }}>
          {t("common.actions.refresh")}
        </Text>
      ) : null}
    </Pressable>
  );
}
