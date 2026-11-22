import { Text, View } from "react-native";
import { Avatar, Card, Chip, EmptyState, KeyValue, LoadingState, Screen, ScreenTitle } from "@/components/ui";
import { useStaff } from "@/hooks/useApiQueries";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

export default function StaffScreen() {
  const t = useT();
  const { colors } = useAppTheme();
  const staff = useStaff();

  return (
    <Screen onRefresh={() => void staff.refetch()} refreshing={staff.isFetching}>
      <ScreenTitle title={t("staff.title")} />
      {staff.isLoading ? <LoadingState /> : null}
      {!staff.isLoading && (staff.data ?? []).length === 0 ? (
        <EmptyState message={t("common.states.empty")} />
      ) : null}
      {(staff.data ?? []).map((member) => (
        <Card key={member.id}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 }}>
              <Avatar name={member.name} size={36} />
              <Text style={{ color: colors.foreground, fontSize: 16, fontWeight: "700", flexShrink: 1 }} numberOfLines={1}>
                {member.name}
              </Text>
            </View>
            <Chip
              label={member.active ? t("common.labels.active") : t("common.labels.inactive")}
              tone={member.active ? "success" : "danger"}
              dot
            />
          </View>
          <KeyValue label={t("common.labels.email")} value={member.email} />
          <KeyValue label={t("common.labels.role")} value={member.role?.name ?? t("dashboard.none")} />
          <KeyValue label={t("common.labels.branch")} value={member.branch?.name ?? t("dashboard.none")} />
        </Card>
      ))}
    </Screen>
  );
}
