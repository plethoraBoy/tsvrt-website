import { MaterialCommunityIcons } from "@expo/vector-icons";
import { APPEARANCE_MODES, LOCALES, type AppearanceMode, type Locale } from "@restaurant-pos/configuration";
import { Text, View } from "react-native";
import { Dropdown } from "@/components/Dropdown";
import { Button, Card, Chip, KeyValue, Screen, ScreenTitle, SectionTitle, TableRow } from "@/components/ui";
import { getApiBaseUrl } from "@/lib/api";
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
        <Dropdown
          label={t("settings.sections.appearance")}
          valueLabel={translate("en", `appearance.${appearance}`)}
          items={APPEARANCE_MODES.map((mode: AppearanceMode) => ({
            key: mode,
            label: translate("en", `appearance.${mode}`),
            icon: <MaterialCommunityIcons name="theme-light-dark" size={18} color={colors.primary} />,
            selected: appearance === mode,
            onPress: () => void setAppearance(mode),
          }))}
        />
      </Card>

      <SectionTitle title={t("settings.sections.language")} />
      <Card>
        <Dropdown
          label={t("settings.sections.language")}
          valueLabel={LOCALE_DISPLAY_NAMES[locale]}
          items={LOCALES.map((option: Locale) => ({
            key: option,
            label: LOCALE_DISPLAY_NAMES[option],
            icon: <MaterialCommunityIcons name="translate" size={18} color={colors.primary} />,
            selected: locale === option,
            onPress: () => void setLocale(option),
          }))}
        />
      </Card>

      <SectionTitle title={t("settings.sections.branches")} />
      <Card>
        {branches.data?.length ? (
          <Dropdown
            label={t("settings.sections.branches")}
            valueLabel={
              branches.data.find((branch) => branch.id === branchId)?.name ??
              t("common.states.offline")
            }
            items={branches.data.map((branch) => ({
              key: branch.id,
              label: branch.name,
              description: branch.code,
              icon: <MaterialCommunityIcons name="storefront" size={18} color={colors.primary} />,
              selected: branchId === branch.id,
              onPress: () => void setBranchId(branch.id),
            }))}
          />
        ) : (
          <Text style={{ color: colors.mutedForeground }}>{t("common.states.offline")}</Text>
        )}
      </Card>

      <SectionTitle title={t("offline.title")} />
      <Card>
        <KeyValue label={t("common.labels.status")} value={online ? t("common.states.online") : t("common.states.offline")} />
        <KeyValue label={t("offline.pending", { count: pending })} value={String(pending)} />
        <KeyValue label={t("common.labels.name")} value={getApiBaseUrl()} />
        <View style={{ marginTop: 10 }}>
          <Button
            label={t("common.actions.refresh")}
            onPress={() => void syncNow()}
            disabled={!online || pending === 0 || syncing}
            loading={syncing}
          />
        </View>
        {operations.slice(0, 10).map((operation) => (
          <TableRow
            key={operation.id}
            title={<Text style={{ color: colors.foreground, fontSize: 12 }}>{operation.type}</Text>}
            trailing={
              <Chip
                label={operation.status}
                tone={operation.status === "FAILED" ? "danger" : operation.status === "SYNCED" ? "success" : "warning"}
              />
            }
          />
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
