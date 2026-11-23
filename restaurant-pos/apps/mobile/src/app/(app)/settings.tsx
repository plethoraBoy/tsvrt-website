import { MaterialCommunityIcons } from "@expo/vector-icons";
import { APPEARANCE_MODES, LOCALES, type AppearanceMode, type Locale } from "@restaurant-pos/configuration";
import { useWindowDimensions, View } from "react-native";
import { Dropdown } from "@/components/Dropdown";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  KeyValue,
  Screen,
  ScreenTitle,
  SectionTitle,
  TableRow,
} from "@/components/ui";
import { getApiBaseUrl } from "@/lib/api";
import { resolveRequestBranchId, visibleBranches } from "@/lib/branchScope";
import { LOCALE_DISPLAY_NAMES } from "@/lib/i18n";
import { useBranches } from "@/hooks/useApiQueries";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { offlineOperationLabel, syncStatusLabel } from "@/lib/offlineMessages";
import { useAuth } from "@/providers/AuthProvider";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useSync } from "@/providers/SyncProvider";
import { useOfflineStore } from "@/stores/offline";
import { usePreferencesStore } from "@/stores/preferences";

export default function SettingsScreen() {
  const t = useT();
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const twoColumns = width >= 720;
  const online = useOnlineStatus();
  const { signOut, user, offlineAccess } = useAuth();
  const { syncNow, pending, syncing } = useSync();
  const branches = useBranches();
  const operations = useOfflineStore((state) => state.operations);
  const { appearance, locale, branchId, setAppearance, setLocale, setBranchId } = usePreferencesStore();

  const cardWidth = { flexBasis: twoColumns ? "48%" : "100%", flexGrow: 1, minWidth: 0 } as const;
  const selectableBranches = visibleBranches(branches.data, user?.branchId);
  const effectiveBranchId = resolveRequestBranchId(
    user?.branchId,
    branchId,
    selectableBranches[0]?.id,
  );

  return (
    <Screen>
      <ScreenTitle
        title={t("settings.title")}
        subtitle={user ? `${user.name} · ${user.role}` : t("app.tagline")}
        eyebrow={t("app.name")}
        icon={<MaterialCommunityIcons name="cog-outline" size={22} color={colors.primary} />}
      />

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <View style={cardWidth}>
          <SectionTitle title={t("settings.sections.appearance")} />
          <Card>
            <Dropdown
              label={t("settings.fields.theme")}
              valueLabel={t(`appearance.${appearance}`)}
              items={APPEARANCE_MODES.map((mode: AppearanceMode) => ({
                key: mode,
                label: t(`appearance.${mode}`),
                icon: <MaterialCommunityIcons name="theme-light-dark" size={18} color={colors.primary} />,
                selected: appearance === mode,
                onPress: () => void setAppearance(mode),
              }))}
            />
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
        </View>

        <View style={cardWidth}>
          <SectionTitle title={t("settings.sections.branches")} />
          <Card>
            {branches.isLoading ? (
              <EmptyState message={t("common.states.loading")} />
            ) : branches.isError || !selectableBranches.length ? (
              <EmptyState
                message={t("common.states.offline")}
                icon={<MaterialCommunityIcons name="storefront-outline" size={26} color={colors.primary} />}
              />
            ) : (
              <Dropdown
                label={t("settings.sections.branches")}
                valueLabel={
                  selectableBranches.find((branch) => branch.id === effectiveBranchId)?.name ??
                  t("common.states.offline")
                }
                items={selectableBranches.map((branch) => ({
                  key: branch.id,
                  label: branch.name,
                  description: branch.code,
                  icon: <MaterialCommunityIcons name="storefront" size={18} color={colors.primary} />,
                  selected: effectiveBranchId === branch.id,
                  onPress: () => void setBranchId(branch.id),
                }))}
              />
            )}
          </Card>
        </View>

        <View style={cardWidth}>
          <SectionTitle
            title={t("offline.title")}
            action={
              <Badge
                label={online ? t("common.states.online") : t("common.states.offline")}
                tone={online ? "success" : "warning"}
                variant="soft"
              />
            }
          />
          <Card>
            <KeyValue label={t("offline.pending", { count: pending })} value={String(pending)} />
            <KeyValue label={t("common.labels.name")} value={getApiBaseUrl()} />
            <Button
              label={t("common.actions.refresh")}
              onPress={() => void syncNow()}
              disabled={!online || pending === 0 || syncing}
              loading={syncing}
              fullWidth
              icon={<MaterialCommunityIcons name="sync" size={17} color={colors.primary} />}
              style={{ marginTop: 12 }}
            />
            {operations.slice(0, 5).map((operation) => (
              <TableRow
                key={operation.id}
                title={offlineOperationLabel(locale, operation.type)}
                trailing={
                  <Chip
                    label={syncStatusLabel(locale, operation.status)}
                    tone={operation.status === "FAILED" ? "danger" : operation.status === "SYNCED" ? "success" : "warning"}
                  />
                }
              />
            ))}
          </Card>
        </View>

        <View style={cardWidth}>
          <SectionTitle title={t("settings.sections.profile")} />
          <Card>
            <KeyValue label={t("settings.users.name")} value={user?.name ?? t("common.states.offline")} />
            <KeyValue label={t("settings.users.email")} value={user?.email ?? ""} />
            <KeyValue
              label={t("settings.users.role")}
              value={user?.role ?? (offlineAccess ? t("common.states.offline") : "")}
            />
            <Button
              label={t("auth.signOut")}
              variant="danger"
              onPress={() => void signOut()}
              fullWidth
              icon={<MaterialCommunityIcons name="logout" size={17} color={colors.primaryForeground} />}
              style={{ marginTop: 12 }}
            />
          </Card>
        </View>
      </View>
    </Screen>
  );
}
