import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";
import { Button, Card, Screen } from "@/components/ui";
import { useAccess } from "@/providers/AccessProvider";
import { useAuth } from "@/providers/AuthProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

const REASON_TEXT: Record<string, string> = {
  "offline-no-cache": "Offline mode needs a previously synced permission profile. Connect once to load your access, or sign in again.",
  "no-grants": "Your account has no active permissions. Ask an administrator to review your role and try again.",
  "no-session": "Your session has ended. Sign in to continue.",
};

export default function AccessDeniedScreen() {
  const router = useRouter();
  const { signOut, offlineAccess } = useAuth();
  const { reason, permissions, refresh, ready } = useAccess();
  const { colors, radii } = useAppTheme();

  return (
    <Screen contentStyle={{ justifyContent: "center", gap: 16 }} safeAreaEdges={["top", "bottom"]}>
      <View style={{ alignItems: "center", gap: 10 }}>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: radii.xl,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.destructive + "1F",
          }}
        >
          <MaterialCommunityIcons name="shield-alert-outline" size={32} color={colors.destructive} />
        </View>
        <Text style={{ fontSize: 21, fontWeight: "700", color: colors.foreground, textAlign: "center" }}>
          Access restricted
        </Text>
      </View>

      <Card style={{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: radii.xl }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 14, lineHeight: 21, textAlign: "center" }}>
          {!ready
            ? "Loading your permissions…"
            : (REASON_TEXT[reason] ?? "You do not have permission to open this module. Your administrator controls which modules are available to your role.")}
        </Text>
        {permissions && permissions.length > 0 ? (
          <Text style={{ marginTop: 12, color: colors.subtle, fontSize: 12, textAlign: "center" }}>
            {permissions.length} permission{permissions.length === 1 ? "" : "s"} loaded for this session.
          </Text>
        ) : null}
      </Card>

      <View style={{ gap: 10 }}>
        {!offlineAccess && ready ? (
          <Button label="Retry access check" onPress={() => void refresh()} variant="secondary" fullWidth size="lg" />
        ) : null}
        <Button
          label="Back to sign in"
          onPress={() => {
            void signOut().finally(() => router.replace("/sign-in"));
          }}
          fullWidth
          size="lg"
        />
      </View>
    </Screen>
  );
}
