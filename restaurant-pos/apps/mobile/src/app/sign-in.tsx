import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useAuth } from "@/providers/AuthProvider";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { Button, Screen } from "@/components/ui";

export default function SignInScreen() {
  const { signIn, signInOffline } = useAuth();
  const t = useT();
  const { colors, radii } = useAppTheme();
  const [email, setEmail] = useState("admin@pos.com");
  const [password, setPassword] = useState("password123");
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
    <Screen contentStyle={{ justifyContent: "center" }}>
      <Text style={{ fontSize: 26, fontWeight: "800", color: colors.foreground }}>
        {t("app.name")}
      </Text>
      <Text style={{ fontSize: 14, color: colors.mutedForeground, marginTop: 6, marginBottom: 28 }}>
        {t("auth.subtitle")}
      </Text>

      <Text style={labelStyle}>{t("auth.email")}</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        style={inputStyle(colors.border, colors.card, colors.foreground, radii.md)}
      />

      <Text style={[labelStyle, { marginTop: 16 }]}>{t("auth.password")}</Text>
      <TextInput
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={inputStyle(colors.border, colors.card, colors.foreground, radii.md)}
      />

      {error ? (
        <Text style={{ color: colors.destructive, marginTop: 12, fontSize: 13 }}>{error}</Text>
      ) : null}

      <View style={{ marginTop: 24 }}>
        <Button label={t("auth.signIn")} onPress={() => void submit()} loading={busy} />
      </View>
      <View style={{ marginTop: 10 }}>
        <Button
          label={`${t("common.states.offline")} — POS`}
          variant="secondary"
          onPress={() => void signInOffline()}
        />
      </View>
      <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 24 }}>
        {t("auth.demoCredentials")}
      </Text>
    </Screen>
  );
}

const labelStyle = { fontSize: 13, fontWeight: "600" as const, marginBottom: 6 };

function inputStyle(border: string, background: string, foreground: string, radius: number) {
  return {
    height: 46,
    borderWidth: 1,
    borderColor: border,
    backgroundColor: background,
    borderRadius: radius,
    color: foreground,
    paddingHorizontal: 12,
  };
}
