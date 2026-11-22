import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";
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
import { useStaff } from "@/hooks/useApiQueries";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

function errorMessage(error: unknown): string | undefined {
  if (error instanceof Error) return error.message || undefined;
  if (typeof error === "string") return error || undefined;
  return undefined;
}

/** The API can return a relation as `{ name }` or as a plain string. */
function relationName(value: unknown, fallback: string): string {
  if (typeof value === "string") return value.trim() || fallback;
  if (value && typeof value === "object") {
    const name = (value as { name?: unknown }).name;
    if (typeof name === "string" && name.trim()) return name;
  }
  return fallback;
}

export default function StaffScreen() {
  const t = useT();
  const { colors } = useAppTheme();
  const staff = useStaff();

  return (
    <Screen onRefresh={() => void staff.refetch()} refreshing={staff.isFetching}>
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
          description={errorMessage(staff.error) ?? t("common.states.offline")}
          retryLabel={t("common.actions.retry")}
          onRetry={() => void staff.refetch()}
        />
      ) : null}
      {!staff.isLoading && !staff.isError && (staff.data ?? []).length === 0 ? (
        <EmptyState message={t("common.states.empty")} />
      ) : null}
      {!staff.isLoading && !staff.isError
        ? (staff.data ?? []).map((member) => (
            <Card key={member.id}>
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
              <KeyValue
                label={t("common.labels.role")}
                value={relationName(member.role, t("dashboard.none"))}
              />
              <KeyValue
                label={t("common.labels.branch")}
                value={relationName(member.branch, t("dashboard.none"))}
              />
            </Card>
          ))
        : null}
    </Screen>
  );
}
