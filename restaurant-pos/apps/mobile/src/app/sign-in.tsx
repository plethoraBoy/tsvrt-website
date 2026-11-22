import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/providers/AuthProvider";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { Alert, Button, Card, Input, Screen } from "@/components/ui";

export default function SignInScreen() {
  const { signIn, signInOffline } = useAuth();
  const t = useT();
  const { colors, radii } = useAppTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "auth.invalid";
      setError(message.startsWith("validation.") ? t(message) : t("auth.invalid"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.hero}>
        <View style={[styles.heroMark, { backgroundColor: colors.primary, borderRadius: radii.xl }]}>
          <View style={styles.heroGlowTop} />
          <View style={styles.heroGlowBottom} />
          <MaterialCommunityIcons name="chef-hat" size={30} color={colors.primaryForeground} />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>{t("app.name")}</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {t("auth.subtitle")}
        </Text>
      </View>

      <Card
        variant="default"
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: radii.xl }]}
      >
        <View style={[styles.cardAccent, { backgroundColor: colors.primary }]} />

        <View style={styles.cardBody}>
          <Input
            label={t("auth.email")}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="username"
            placeholder="name@restaurant.com"
            placeholderTextColor={colors.mutedForeground}
            startElement={
              <MaterialCommunityIcons name="email-outline" size={19} color={colors.mutedForeground} />
            }
            inputStyle={styles.inputText}
          />

          <Input
            label={t("auth.password")}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoComplete="current-password"
            placeholder="••••••••"
            placeholderTextColor={colors.mutedForeground}
            onSubmitEditing={() => void submit()}
            startElement={
              <MaterialCommunityIcons name="lock-outline" size={19} color={colors.mutedForeground} />
            }
            endElement={
              <Pressable
                onPress={() => setShowPassword((value) => !value)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                hitSlop={8}
                style={styles.eyeButton}
              >
                <MaterialCommunityIcons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={19}
                  color={colors.mutedForeground}
                />
              </Pressable>
            }
            inputStyle={styles.inputText}
          />

          {error ? (
            <Alert title={error} tone="danger" style={styles.error} />
          ) : null}

          <Button
            label={t("auth.signIn")}
            onPress={() => void submit()}
            loading={busy}
            size="lg"
            fullWidth
            icon={<MaterialCommunityIcons name="login" size={18} color={colors.primaryForeground} />}
            style={[styles.primaryButton, { backgroundColor: colors.primary, borderRadius: radii.lg }]}
          />

          <Button
            label={`${t("common.states.offline")} — POS`}
            variant="secondary"
            size="lg"
            fullWidth
            onPress={() => void signInOffline()}
            icon={<MaterialCommunityIcons name="wifi-off" size={18} color={colors.foreground} />}
            style={[styles.offlineButton, { backgroundColor: colors.secondary, borderRadius: radii.lg }]}
          />
        </View>
      </Card>

      <View style={styles.footer}>
        <View style={[styles.footerDot, { backgroundColor: colors.success }]} />
        <Text style={[styles.footerText, { color: colors.mutedForeground }]}>{t("app.name")}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: "center",
    paddingVertical: 28,
  },
  hero: {
    alignItems: "center",
    marginBottom: 28,
  },
  heroMark: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
    overflow: "hidden",
  },
  heroGlowTop: {
    position: "absolute",
    width: 52,
    height: 52,
    top: -24,
    left: -16,
    borderRadius: 26,
    backgroundColor: "rgba(255, 255, 255, 0.18)",
  },
  heroGlowBottom: {
    position: "absolute",
    width: 44,
    height: 44,
    bottom: -22,
    right: -14,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 6,
  },
  card: {
    padding: 0,
    marginBottom: 0,
    overflow: "hidden",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 6,
  },
  cardAccent: {
    height: 4,
  },
  cardBody: {
    padding: 20,
  },
  inputText: {
    fontSize: 15,
    fontWeight: "500",
  },
  eyeButton: {
    padding: 4,
  },
  error: {
    marginBottom: 14,
  },
  primaryButton: {
    marginTop: 4,
  },
  offlineButton: {
    marginTop: 10,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 22,
  },
  footerDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  footerText: {
    fontSize: 12,
    fontWeight: "600",
  },
});
