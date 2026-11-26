import { MaterialCommunityIcons } from "@expo/vector-icons";
import { memo, useCallback, useMemo } from "react";
import { FlatList, RefreshControl, Text, View, type ListRenderItem } from "react-native";
import {
  Avatar,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  KeyValue,
  LoadingState,
  Screen,
  ScreenTitle,
} from "@/components/ui";
import { useStaff, type StaffRecord } from "@/hooks/useApiQueries";
import { resolveLocalizedError } from "@/lib/messages";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

/** The API can return a relation as `{ name }` or as a plain string. */
function relationName(value: unknown, fallback: string): string {
  if (typeof value === "string") return value.trim() || fallback;
  if (value && typeof value === "object") {
    const name = (value as { name?: unknown }).name;
    if (typeof name === "string" && name.trim()) return name;
  }
  return fallback;
}

const staffKeyExtractor = (member: StaffRecord) => member.id;

const StaffRow = memo(function StaffRow({ member }: { member: StaffRecord }) {
  const t = useT();
  const { colors } = useAppTheme();
  return (
    <Card>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          minWidth: 0,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1, minWidth: 0 }}>
          <Avatar name={member.name} size={36} />
          <Text
            style={{ color: colors.foreground, fontSize: 16, fontWeight: "700", flexShrink: 1, minWidth: 0 }}
            numberOfLines={1}
          >
            {member.name}
          </Text>
        </View>
        <Chip
          label={member.active ? t("common.labels.active") : t("common.labels.inactive")}
          tone={member.active ? "success" : "danger"}
          dot
          style={{ flexShrink: 0 }}
        />
      </View>
      <KeyValue label={t("common.labels.email")} value={member.email} />
      <KeyValue label={t("common.labels.role")} value={relationName(member.role, t("dashboard.none"))} />
      <KeyValue label={t("common.labels.branch")} value={relationName(member.branch, t("dashboard.none"))} />
    </Card>
  );
});

export default function StaffScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const staff = useStaff();

  const rows = useMemo(() => staff.data ?? [], [staff.data]);
  const renderItem = useCallback<ListRenderItem<StaffRecord>>(
    ({ item }) => <StaffRow member={item} />,
    [],
  );
  const header = useMemo(
    () => (
      <>
        <ScreenTitle
          title={t("staff.title")}
          subtitle={t("app.tagline")}
          eyebrow={t("app.name")}
          icon={<MaterialCommunityIcons name="account-group-outline" size={22} color={colors.primary} />}
        />
        {staff.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
        {staff.isError ? (
          <ErrorState
            message={t("common.states.error")}
            description={resolveLocalizedError(locale, staff.error, "common.states.offline")}
            retryLabel={t("common.actions.retry")}
            onRetry={() => void staff.refetch()}
          />
        ) : null}
      </>
    ),
    [colors.primary, locale, staff, t],
  );
  const empty = useMemo(() => <EmptyState message={t("common.states.empty")} />, [t]);
  const refreshControl = useMemo(
    () => <RefreshControl refreshing={staff.isFetching} onRefresh={() => void staff.refetch()} />,
    [staff],
  );

  return (
    <Screen scroll={false}>
      <FlatList
        data={rows}
        keyExtractor={staffKeyExtractor}
        renderItem={renderItem}
        initialNumToRender={10}
        windowSize={5}
        ListHeaderComponent={header}
        ListEmptyComponent={!staff.isLoading && !staff.isError ? empty : undefined}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </Screen>
  );
}
