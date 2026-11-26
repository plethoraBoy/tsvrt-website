import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Badge,
  Button,
  Chip,
  ConnectionBadge,
  Toast,
  haptic,
  type ToastTone,
} from "@/components/design-system";
import { APPEARANCE_OPTIONS, DESKTOP_PRINTER, LANGUAGE_OPTIONS, serverHostLabel } from "@/lib/api/settings";
import { useAccess } from "@/providers/AccessProvider";
import { useLocale } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { usePreferencesStore } from "@/stores/preferences";
import { useSessionStore } from "@/store/session";
import { useServerProbe } from "./hooks";

/** Server, printer placeholder, appearance, language and logout. */
export function SettingsScreenContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { localeDisplayName } = useLocale();
  const { permissions } = useAccess();
  const probe = useServerProbe();
  const serverUrl = useSessionStore((state) => state.serverUrl);
  const pairingToken = useSessionStore((state) => state.pairingToken);
  const user = useSessionStore((state) => state.user);
  const connectionStatus = useSessionStore((state) => state.connectionStatus);
  const signOut = useSessionStore((state) => state.signOut);
  const forgetConnection = useSessionStore((state) => state.forgetConnection);
  const { appearance, locale, setAppearance, setLocale } = usePreferencesStore();
  const [notice, setNotice] = useState<{ message: string; tone: ToastTone } | null>(null);

  const notify = (message: string, tone: ToastTone = "info") => setNotice({ message, tone });

  const checkConnection = () => {
    haptic("selection");
    probe.mutate(
      { serverUrl, pairingToken },
      {
        onSuccess: () => {
          haptic("success");
          notify("Server is online.", "success");
        },
        onError: (error) => {
          haptic("error");
          notify(error instanceof Error ? error.message : "Couldn't reach the server.", "error");
        },
      },
    );
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  const handleForget = async () => {
    await forgetConnection();
    router.replace("/connect");
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ gap: 16, padding: 16, paddingBottom: Math.max(insets.bottom, 16) + 16, flexGrow: 1 }}
    >
      <View className="gap-1">
        <Text className="text-section-title font-bold text-foreground">Settings</Text>
        <Text className="text-caption text-muted-foreground">
          {user?.name ? `${user.name}${user.role ? ` · ${user.role}` : ""}` : "Device preferences"}
        </Text>
      </View>

      {notice ? (
        <Toast id={0} message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />
      ) : null}

      {/* Server connection */}
      <View className="gap-2">
        <Text className="text-title font-bold text-foreground">Server connection</Text>
        <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
          <View className="flex-row items-center justify-between gap-2">
            <View className="min-w-0 flex-1 gap-1">
              <Text className="text-card-title font-semibold text-foreground">{serverHostLabel(serverUrl)}</Text>
              <Text className="text-caption text-muted-foreground">
                {pairingToken ? "Pairing token saved" : "No pairing token configured"}
              </Text>
            </View>
            <ConnectionBadge compact online={connectionStatus === "online"} />
          </View>
          <View className="flex-row flex-wrap gap-2">
            <Button
              label="Check connection"
              size="sm"
              variant="outline"
              onPress={checkConnection}
              loading={probe.isPending}
            />
            <Button
              label="Change server"
              size="sm"
              variant="secondary"
              onPress={() => router.push("/connect")}
              iconLeft={<MaterialCommunityIcons name="lan-connect" size={17} color={colors.foreground} />}
            />
            <Button label="Forget server" size="sm" variant="ghost" onPress={() => void handleForget()} />
          </View>
          <Text className="text-caption text-muted-foreground">
            The phone and desktop must be on the same Wi-Fi. Use the desktop QR code to re-pair after a network change.
          </Text>
        </View>
      </View>

      {/* Printer placeholder */}
      <View className="gap-2">
        <Text className="text-title font-bold text-foreground">Printer</Text>
        <View className="gap-2 rounded-2xl border border-border bg-surface p-4">
          <View className="flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-muted">
              <MaterialCommunityIcons name="printer-outline" size={22} color={colors.mutedForeground} />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-card-title font-semibold text-foreground">{DESKTOP_PRINTER.title}</Text>
              <Text className="text-caption text-muted-foreground">{DESKTOP_PRINTER.status}</Text>
            </View>
            <Badge label="Placeholder" tone="neutral" />
          </View>
          <Text className="text-body text-muted-foreground">{DESKTOP_PRINTER.description}</Text>
          <Button
            label="Print via desktop"
            size="sm"
            variant="outline"
            onPress={() => notify("Printing is handled by the desktop terminal.", "info")}
          />
        </View>
      </View>

      {/* Appearance */}
      <View className="gap-2">
        <Text className="text-title font-bold text-foreground">Appearance</Text>
        <View className="flex-row flex-wrap gap-2 rounded-2xl border border-border bg-surface p-4">
          {APPEARANCE_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={appearance === option.value}
              onPress={() => {
                void setAppearance(option.value);
                notify(`Theme set to ${option.label}.`, "info");
              }}
            />
          ))}
        </View>
      </View>

      {/* Language */}
      <View className="gap-2">
        <Text className="text-title font-bold text-foreground">Language</Text>
        <View className="flex-row flex-wrap gap-2 rounded-2xl border border-border bg-surface p-4">
          {LANGUAGE_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={locale === option.value}
              onPress={() => {
                void setLocale(option.value);
                notify(`Language set to ${localeDisplayName}.`, "info");
              }}
            />
          ))}
        </View>
        <Text className="text-caption text-muted-foreground">Tamil is available when the shared locale catalog is loaded.</Text>
      </View>

      {/* Access + sign out */}
      <View className="gap-2">
        <Text className="text-title font-bold text-foreground">Account</Text>
        <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
          <View className="flex-row justify-between gap-2">
            <Text className="text-body text-muted-foreground">Name</Text>
            <Text className="text-body font-semibold text-foreground">{user?.name ?? "Unknown"}</Text>
          </View>
          <View className="flex-row justify-between gap-2">
            <Text className="text-body text-muted-foreground">Permissions</Text>
            <Text className="text-body tabular-nums text-foreground">{permissions?.length ?? 0} granted</Text>
          </View>
          <Button
            label="Sign out"
            variant="danger"
            onPress={() => void handleSignOut()}
            iconLeft={<MaterialCommunityIcons name="logout" size={18} color="#ffffff" />}
          />
        </View>
      </View>
    </ScrollView>
  );
}
