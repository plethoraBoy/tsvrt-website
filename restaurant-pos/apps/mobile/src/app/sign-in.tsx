import { useEffect, useRef, useState, type ElementRef } from "react";
import { Keyboard, Pressable, StyleSheet, Text, TextInput as RNTextInput, useWindowDimensions, View } from "react-native";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  AUTH_ERROR_MESSAGE_KEYS,
  authErrorKind,
  validateCredentials,
  type CredentialFieldErrors,
} from "@/lib/authForm";
import { getApiBaseUrl } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { Alert, Button, Card, Input, Screen } from "@/components/ui";

export default function SignInScreen() {
  const { signIn, signInOffline, authenticated } = useAuth();
  const router = useRouter();
  const t = useT();
  const { colors, radii } = useAppTheme();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<CredentialFieldErrors>({});
  const { width, height } = useWindowDimensions();
  const wideLandscape = width >= 720 && height < 560;
  const mounted = useRef(true);
  const passwordRef = useRef<ElementRef<typeof RNTextInput> | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // The index redirect only runs once. If auth is granted while this screen is
  // mounted, move forward immediately instead of waiting for an app restart.
  useEffect(() => {
    // The index route resolves the first module authorized by the backend, so
    // sign-in never hardcodes a destination or bypasses role checks.
    if (authenticated) router.replace("/");
  }, [authenticated, router]);

  function describeError(reason: unknown): string {
    return t(AUTH_ERROR_MESSAGE_KEYS[authErrorKind(reason)]);
  }

  async function submit() {
    if (busy || offlineBusy) return;
    const validation = validateCredentials({ identifier, password });
    setFieldErrors(validation);
    if (Object.keys(validation).length > 0) {
      setError(null);
      return;
    }
    Keyboard.dismiss();
    setBusy(true);
    setError(null);
    try {
      await signIn(identifier, password);
    } catch (reason) {
      if (mounted.current) setError(describeError(reason));
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  async function submitOffline() {
    if (busy || offlineBusy) return;
    setOfflineBusy(true);
    setError(null);
    try {
      await signInOffline();
    } catch (reason) {
      if (mounted.current) setError(describeError(reason));
    } finally {
      if (mounted.current) setOfflineBusy(false);
    }
  }

  const version = Constants.expoConfig?.version ?? "1.0.0";
  const endpoint = getApiBaseUrl().replace(/^https?:\/\//, "");

  return (
    <Screen
      contentStyle={[styles.content, wideLandscape ? styles.contentWide : null]}
      keyboardAvoiding
      safeAreaEdges={["top", "bottom"]}
    >
      <View style={styles.outer}>
        <View style={[styles.layout, wideLandscape ? styles.layoutWide : null]}>
          <View style={[styles.hero, wideLandscape ? styles.heroWide : null]}>
          <View style={[styles.heroMark, { backgroundColor: colors.primary, borderRadius: radii.lg }]}>
            <MaterialCommunityIcons name="chef-hat" size={28} color={colors.primaryForeground} />
          </View>
          <Text style={[styles.brand, { color: colors.primary }]}>{t("app.name")}</Text>
          <Text style={[styles.title, { color: colors.foreground }]}>{t("auth.title")}</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            {t("auth.subtitle")}
          </Text>
        </View>

        <Card
          variant="default"
          style={[
            styles.card,
            wideLandscape ? styles.cardWide : null,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: radii.xl,
            },
          ]}
        >
          <View style={styles.cardBody}>
            <Input
              label={t("auth.identifier")}
              value={identifier}
              onChangeText={(value) => {
                setIdentifier(value);
                setFieldErrors((current) => ({ ...current, identifier: undefined }));
                if (error) setError(null);
              }}
              error={fieldErrors.identifier ? t("validation.identifier.required") : undefined}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              returnKeyType="next"
              placeholder={t("auth.identifier")}
              placeholderTextColor={colors.mutedForeground}
              startElement={
                <MaterialCommunityIcons name="account-outline" size={19} color={colors.mutedForeground} />
              }
              inputStyle={styles.inputText}
              onSubmitEditing={() => passwordRef.current?.focus()}
            />

            <Input
              label={t("auth.password")}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setFieldErrors((current) => ({ ...current, password: undefined }));
                if (error) setError(null);
              }}
              error={fieldErrors.password ? t("validation.json.required") : undefined}
              secureTextEntry={!showPassword}
              autoComplete="current-password"
              returnKeyType="go"
              blurOnSubmit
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
                  hitSlop={12}
                  style={styles.eyeButton}
                >
                  <MaterialCommunityIcons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color={colors.mutedForeground}
                  />
                </Pressable>
              }
              inputStyle={styles.inputText}
              inputRef={passwordRef}
            />

            {error ? <Alert title={error} tone="danger" style={styles.error} /> : null}

            <Button
              label={busy ? t("auth.signingIn") : t("auth.signIn")}
              onPress={() => void submit()}
              loading={busy}
              disabled={offlineBusy}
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
              disabled={busy || offlineBusy}
              loading={offlineBusy}
              onPress={() => void submitOffline()}
              icon={<MaterialCommunityIcons name="wifi-off" size={18} color={colors.foreground} />}
              style={[styles.offlineButton, { backgroundColor: colors.secondary, borderRadius: radii.lg }]}
            />
          </View>
        </Card>
        </View>

        <View style={styles.footer}>
          <View style={[styles.footerDot, { backgroundColor: colors.success }]} />
          <Text style={[styles.footerText, { color: colors.mutedForeground }]} numberOfLines={1}>
            {endpoint} · v{version}
          </Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  outer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  content: {
    justifyContent: "center",
    paddingVertical: 24,
  },
  contentWide: {
    paddingVertical: 10,
  },
  layout: {
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
  },
  layoutWide: {
    maxWidth: 880,
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
  },
  hero: {
    alignItems: "center",
    marginBottom: 24,
  },
  heroWide: {
    flex: 1,
    marginBottom: 0,
  },
  heroMark: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  brand: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "800",
    letterSpacing: 1.4,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    textAlign: "center",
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
  },
  cardWide: {
    flex: 1.2,
  },
  cardBody: {
    padding: 20,
    gap: 14,
  },
  inputText: {
    fontSize: 15,
    fontWeight: "500",
  },
  eyeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  error: {
    marginBottom: 0,
  },
  primaryButton: {
    marginTop: 2,
  },
  offlineButton: {
    marginTop: 0,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 20,
    paddingHorizontal: 12,
  },
  footerDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  footerText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "500",
  },
});
