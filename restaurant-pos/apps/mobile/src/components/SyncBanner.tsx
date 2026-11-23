import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import {
  getLastStorageFailure,
  subscribeStorageFailures,
} from "@/lib/storageErrors";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useSync } from "@/providers/SyncProvider";

export function SyncBanner() {
  const online = useOnlineStatus();
  const { pending, failed, conflicts, syncing, syncNow, retryFailed } = useSync();
  const { colors, radii, isDark } = useAppTheme();
  const t = useT();
  const [storageError, setStorageError] = useState(() => getLastStorageFailure()?.message ?? null);

  useEffect(() => subscribeStorageFailures((failure) => setStorageError(failure.message)), []);

  if (online && pending === 0 && failed === 0 && conflicts === 0 && !storageError) return null;

  const background = online ? colors.secondary : colors.warning;
  const foreground = online ? colors.foreground : isDark ? colors.background : colors.primaryForeground;

  const hasQueue = pending > 0 || failed > 0 || conflicts > 0 || syncing;

  return (
    <View style={{ marginBottom: 12 }}>
      {hasQueue ? (
        <Pressable
          onPress={() => void syncNow()}
          accessibilityRole="button"
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: background,
            borderRadius: radii.md,
            paddingHorizontal: 12,
            paddingVertical: 10,
            minHeight: 44,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: foreground, fontWeight: "700", fontSize: 13 }}>
              {online ? t("offline.syncing", { count: pending }) : t("common.states.offline")}
            </Text>
            <Text style={{ color: foreground, fontSize: 11, opacity: 0.85 }}>
              {conflicts > 0
                ? t("offline.conflict")
                : failed > 0
                  ? t("offline.failed")
                  : syncing
                    ? t("common.states.syncing")
                    : t("offline.pending", { count: pending })}
            </Text>
          </View>
          {online && pending > 0 ? (
            <Text style={{ color: foreground, fontWeight: "700", marginLeft: 8 }}>
              {t("common.actions.refresh")}
            </Text>
          ) : null}
        </Pressable>
      ) : null}
      {failed > 0 || conflicts > 0 ? (
        <Pressable
          onPress={() => void retryFailed()}
          accessibilityRole="button"
          style={{
            marginTop: 6,
            borderRadius: radii.md,
            borderWidth: 1,
            borderColor: colors.destructive,
            paddingHorizontal: 12,
            paddingVertical: 8,
            minHeight: 44,
          }}
        >
          <Text style={{ color: colors.destructive, fontWeight: "700", fontSize: 12 }}>
            {t("syncStatus.actions.retry")}
          </Text>
        </Pressable>
      ) : null}
      {storageError ? (
        <Text style={{ color: colors.destructive, fontSize: 11, marginTop: 6 }}>
          {t("syncStatus.storageError", { value: storageError })}
        </Text>
      ) : null}
    </View>
  );
}
