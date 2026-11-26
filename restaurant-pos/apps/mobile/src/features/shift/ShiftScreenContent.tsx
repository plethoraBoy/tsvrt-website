import { MaterialCommunityIcons } from "@expo/vector-icons";
import { formatDateTime, PERMISSIONS } from "@restaurant-pos/shared";
import { FlashList, type ListRenderItem } from "@shopify/flash-list";
import { useCallback, useMemo, useState } from "react";
import { RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Badge, Button, EmptyState, Input, SkeletonRow, haptic } from "@/components/design-system";
import { parseMoneyInputToMinor } from "@/features/sell/cart";
import { friendlyApiMessage } from "@/lib/api/errors";
import { buildShiftSummary } from "@/lib/api/reports";
import { formatMoney } from "@/lib/money";
import { useAccess } from "@/providers/AccessProvider";
import { useLocale } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { SHIFT_MANAGE_PERMISSION } from "@/features/settings/screenAccess";
import { usePosDashboard, usePosSales } from "@/features/reports/hooks";
import { expectedTillMinor, shiftVarianceMinor, type ShiftView } from "./balance";
import { useCloseShift, useOpenShift, useShifts } from "./hooks";

/** Shift open/close with a cash count and variance in integer minor units. */
export function ShiftScreenContent() {
  const { colors } = useAppTheme();
  const { locale } = useLocale();
  const insets = useSafeAreaInsets();
  const { can } = useAccess();
  const canView = can(PERMISSIONS.staff.view);
  const canManage = can(SHIFT_MANAGE_PERMISSION);
  const shiftsQuery = useShifts();
  const salesQuery = usePosSales();
  const dashboardQuery = usePosDashboard();
  const openShift = useOpenShift();
  const closeShift = useCloseShift();
  const [openingCash, setOpeningCash] = useState("");
  const [countedCash, setCountedCash] = useState("");
  const [error, setError] = useState<string | null>(null);

  const shifts = useMemo(() => shiftsQuery.data ?? [], [shiftsQuery.data]);
  const active = useMemo(() => shifts.find((shift) => shift.status === "OPEN") ?? null, [shifts]);
  const cashSalesMinor = useMemo(() => {
    if (!salesQuery.data || !dashboardQuery.data) return 0;
    return buildShiftSummary(dashboardQuery.data, salesQuery.data).cashMinor;
  }, [salesQuery.data, dashboardQuery.data]);
  const expectedMinor = active ? expectedTillMinor(active.openingCashMinor, cashSalesMinor) : 0;
  const countedMinor = parseMoneyInputToMinor(countedCash);
  const liveVariance = active && countedCash.trim() ? shiftVarianceMinor({ ...active, closingCashMinor: countedMinor }, cashSalesMinor) : null;
  const recordedVariance = active ? shiftVarianceMinor(active, cashSalesMinor) : null;

  const handleOpen = () => {
    const minor = parseMoneyInputToMinor(openingCash);
    if (minor < 0) {
      setError("Enter a valid opening cash amount.");
      haptic("error");
      return;
    }
    setError(null);
    openShift.mutate(minor, {
      onSuccess: () => {
        haptic("success");
        setOpeningCash("");
      },
      onError: (mutationError) => {
        haptic("error");
        setError(friendlyApiMessage(mutationError));
      },
    });
  };

  const handleClose = () => {
    if (!active) return;
    if (!countedCash.trim()) {
      setError("Count the cash in the drawer before closing.");
      haptic("error");
      return;
    }
    setError(null);
    closeShift.mutate(
      { shiftId: active.id, closingCashMinor: countedMinor },
      {
        onSuccess: () => {
          haptic("success");
          setCountedCash("");
        },
        onError: (mutationError) => {
          haptic("error");
          setError(friendlyApiMessage(mutationError));
        },
      },
    );
  };

  const renderItem = useCallback<ListRenderItem<ShiftView>>(
    ({ item }) => (
      <View className="min-h-12 w-full gap-1 rounded-xl border border-border bg-surface p-3">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-card-title font-semibold text-foreground" numberOfLines={1}>
            {item.startTime ? formatDateTime(item.startTime, locale) : "Shift"}
          </Text>
          <Badge label={item.status} tone={item.status === "OPEN" ? "warning" : "success"} dot />
        </View>
        <View className="flex-row justify-between gap-2">
          <Text className="text-caption text-muted-foreground">
            Opened {formatMoney(item.openingCashMinor, locale)}
          </Text>
          <Text className="text-caption tabular-nums text-foreground">
            {item.closingCashMinor === null
              ? "Not counted"
              : `Closed ${formatMoney(item.closingCashMinor, locale)}`}
          </Text>
        </View>
      </View>
    ),
    [locale],
  );
  const keyExtractor = useCallback((shift: ShiftView) => shift.id, []);

  if (!canView) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-4">
        <EmptyState
          title="Shifts aren't available"
          description="Your role needs staff.view to see shift history."
          icon={<MaterialCommunityIcons name="lock-outline" size={32} color={colors.mutedForeground} />}
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingBottom: Math.max(insets.bottom, 8) }}>
      <FlashList
        data={shifts}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        drawDistance={300}
        contentContainerStyle={{ padding: 16, flexGrow: 1 }}
        refreshControl={
          <RefreshControl refreshing={shiftsQuery.isFetching} onRefresh={() => void shiftsQuery.refetch()} />
        }
        ListHeaderComponent={
          <View className="mb-4 gap-3">
            <Text className="text-section-title font-bold text-foreground">Shift & cash count</Text>

            {active ? (
              <View className="gap-3 rounded-2xl border border-primary bg-surface p-4">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-title font-bold text-foreground">Shift is open</Text>
                  <Badge label={active.status} tone="warning" dot />
                </View>
                <Text className="text-caption text-muted-foreground">
                  Opened {active.startTime ? formatDateTime(active.startTime, locale) : "just now"} · float{" "}
                  {formatMoney(active.openingCashMinor, locale)}
                </Text>
                <View className="flex-row justify-between gap-2">
                  <Text className="text-body text-muted-foreground">Expected till (float + cash sales)</Text>
                  <Text className="text-label font-bold tabular-nums text-foreground">
                    {formatMoney(expectedMinor, locale)} · {expectedMinor} minor units
                  </Text>
                </View>
                {recordedVariance !== null ? (
                  <View className="flex-row justify-between gap-2">
                    <Text className="text-body text-muted-foreground">Recorded variance</Text>
                    <Text className="text-label font-semibold tabular-nums text-foreground">
                      {formatMoney(recordedVariance, locale)} · {recordedVariance} minor units
                    </Text>
                  </View>
                ) : null}

                {canManage ? (
                  <View className="gap-2">
                    <Input
                      label="Counted closing cash"
                      value={countedCash}
                      onChangeText={(value) => {
                        setCountedCash(value);
                        setError(null);
                      }}
                      placeholder="0.00"
                      keyboardType="decimal-pad"
                      error={error}
                      helperText="Count coins and notes in the drawer, then close the shift."
                    />
                    {liveVariance !== null ? (
                      <View className="flex-row justify-between rounded-xl border border-border bg-background px-3 py-2">
                        <Text className="text-body text-muted-foreground">Variance if closed now</Text>
                        <Text className="text-label font-bold tabular-nums text-foreground">
                          {formatMoney(liveVariance, locale)} · {liveVariance} minor units
                        </Text>
                      </View>
                    ) : null}
                    <Button
                      label={closeShift.isPending ? "Closing…" : "Close shift"}
                      variant="primary"
                      onPress={handleClose}
                      loading={closeShift.isPending}
                      iconLeft={<MaterialCommunityIcons name="cash-register" size={18} color="#ffffff" />}
                    />
                  </View>
                ) : (
                  <Text className="text-caption text-muted-foreground">
                    Your role can view shifts but needs staff.manage to close them.
                  </Text>
                )}
              </View>
            ) : canManage ? (
              <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
                <Text className="text-title font-bold text-foreground">Open a shift</Text>
                <Input
                  label="Opening cash float"
                  value={openingCash}
                  onChangeText={(value) => {
                    setOpeningCash(value);
                    setError(null);
                  }}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  error={error}
                  helperText="Enter the cash you are placing in the drawer."
                />
                <Button
                  label={openShift.isPending ? "Opening…" : "Open shift"}
                  onPress={handleOpen}
                  loading={openShift.isPending}
                  iconLeft={<MaterialCommunityIcons name="cash-register" size={18} color="#ffffff" />}
                />
              </View>
            ) : (
              <EmptyState
                title="No open shift"
                description="A manager needs to open a shift before sales can be counted."
                icon={<MaterialCommunityIcons name="cash-register" size={30} color={colors.mutedForeground} />}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          shiftsQuery.isLoading ? (
            <View className="gap-2">
              <SkeletonRow />
              <SkeletonRow />
            </View>
          ) : shiftsQuery.isError ? (
            <EmptyState
              title="Couldn't load shifts"
              description={friendlyApiMessage(shiftsQuery.error)}
              actionLabel="Try again"
              onAction={() => void shiftsQuery.refetch()}
              tone="warning"
            />
          ) : (
            <EmptyState title="No shifts yet" description="Open a shift to start counting cash." />
          )
        }
      />
    </View>
  );
}
