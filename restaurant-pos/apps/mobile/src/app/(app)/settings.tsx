import { APPEARANCE_MODES, LOCALES, type AppearanceMode, type Locale } from "@restaurant-pos/configuration";
import { Text, View } from "react-native";
import { Badge, Button, Card, KeyValue, Screen, ScreenTitle, SectionTitle } from "@/components/ui";
import { apiBaseUrl } from "@/lib/api";
import { translate, LOCALE_DISPLAY_NAMES } from "@/lib/i18n";
import { useBranches } from "@/hooks/useApiQueries";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useAuth } from "@/providers/AuthProvider";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useSync } from "@/providers/SyncProvider";
import { useOfflineStore } from "@/stores/offline";
import { usePreferencesStore } from "@/stores/preferences";

export default function SettingsScreen() {
  const t = useT();
  const { colors } = useAppTheme();
  const online = useOnlineStatus();
  const { signOut, user, offlineAccess } = useAuth();
  const { syncNow, pending, syncing } = useSync();
  const branches = useBranches();
  const operations = useOfflineStore((state) => state.operations);
  const { appearance, locale, branchId, setAppearance, setLocale, setBranchId } = usePreferencesStore();

  return (
    <Screen>
      <ScreenTitle title={t("settings.title")} subtitle={t("app.tagline")} />

      <SectionTitle title={t("settings.sections.appearance")} />
      <Card>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {APPEARANCE_MODES.map((mode: AppearanceMode) => (
            <Button
              key={mode}
              label={translate("en", `appearance.${mode}`)}
              variant={appearance === mode ? "primary" : "secondary"}
              onPress={() => void setAppearance(mode)}
            />
          ))}
        </View>
      </Card>

      <SectionTitle title={t("settings.sections.language")} />
      <Card>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {LOCALES.map((option: Locale) => (
            <Button
              key={option}
              label={LOCALE_DISPLAY_NAMES[option]}
              variant={locale === option ? "primary" : "secondary"}
              onPress={() => void setLocale(option)}
            />
          ))}
        </View>
      </Card>

      <SectionTitle title={t("settings.sections.branches")} />
      <Card>
        {branches.data?.length ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {branches.data.map((branch) => (
              <Button
                key={branch.id}
                label={branch.name}
                variant={branchId === branch.id ? "primary" : "secondary"}
                onPress={() => void setBranchId(branch.id)}
              />
            ))}
          </View>
        ) : (
          <Text style={{ color: colors.mutedForeground }}>{t("common.states.offline")}</Text>
        )}
      </Card>

      <SectionTitle title={t("offline.title")} />
      <Card>
        <KeyValue label={t("common.labels.status")} value={online ? t("common.states.online") : t("common.states.offline")} />
        <KeyValue label={t("offline.pending", { count: pending })} value={String(pending)} />
        <KeyValue label={t("common.labels.name")} value={apiBaseUrl} />
        <View style={{ marginTop: 10 }}>
          <Button
            label={t("common.actions.refresh")}
            onPress={() => void syncNow()}
            disabled={!online || pending === 0 || syncing}
            loading={syncing}
          />
        </View>
        {operations.slice(0, 10).map((operation) => (
          <View
            key={operation.id}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <Text style={{ color: colors.foreground, fontSize: 12 }}>{operation.type}</Text>
            <Badge
              label={operation.status}
              tone={operation.status === "FAILED" ? "danger" : operation.status === "SYNCED" ? "success" : "warning"}
            />
          </View>
        ))}
      </Card>

      <SectionTitle title={t("settings.sections.general")} />
      <Card>
        <KeyValue label={t("common.labels.name")} value={user?.name ?? t("common.states.offline")} />
        <KeyValue label={t("common.labels.role")} value={user?.role ?? (offlineAccess ? t("common.states.offline") : "")} />
        <View style={{ marginTop: 10 }}>
          <Button label={t("auth.signOut")} variant="danger" onPress={() => void signOut()} />
        </View>
      </Card>
    </Screen>
  );
}
