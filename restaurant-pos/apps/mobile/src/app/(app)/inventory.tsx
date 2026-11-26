import { MaterialCommunityIcons } from "@expo/vector-icons";
import { createOfflineOperation } from "@restaurant-pos/business-logic";
import { API_ROUTES } from "@restaurant-pos/configuration";
import { stockAdjustmentSchema } from "@restaurant-pos/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { memo, useCallback, useMemo, useState } from "react";
import { FlatList, Modal, RefreshControl, Text, View, type ListRenderItem } from "react-native";
import { Alert, Button, Card, Chip, EmptyState, ErrorState, Input, KeyValue, LoadingState, Screen, ScreenTitle, type AlertTone } from "@/components/ui";
import { SyncBanner } from "@/components/SyncBanner";
import { Can } from "@/components/designSystem";
import { ACTION_PERMISSIONS } from "@/lib/access";
import { api } from "@/lib/api";
import { resolveRequestBranchId } from "@/lib/branchScope";
import { resolveLocalizedError, translateKnownMessage } from "@/lib/messages";
import { formatQuantity } from "@/lib/money";
import { classifySyncFailure } from "@/lib/syncErrors";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useBranches, useInventory, type InventoryRecord } from "@/hooks/useApiQueries";
import { useAccess } from "@/providers/AccessProvider";
import { useAuth } from "@/providers/AuthProvider";
import { useNotificationStore } from "@/stores/notifications";
import { useOfflineStore } from "@/stores/offline";
import { usePreferencesStore } from "@/stores/preferences";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

const inventoryKeyExtractor = (row: InventoryRecord) => row.id;

/** Memoized stock row; recomputes the low-stock tone only for its own item. */
const InventoryRow = memo(function InventoryRow({ row }: { row: InventoryRecord }) {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const quantityValue = Number(row.quantity);
  const minimum = Number(row.ingredient?.minStock ?? 0);
  const low = quantityValue <= minimum;
  return (
    <Card>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          minWidth: 0,
        }}
      >
        <Text style={{ color: colors.foreground, fontWeight: "700", flexShrink: 1, minWidth: 0 }} numberOfLines={2}>
          {row.ingredient?.name ?? row.ingredientId}
        </Text>
        <Chip
          label={low ? t("inventory.alerts.lowStock") : t("menu.values.available")}
          tone={low ? "danger" : "success"}
          dot
          style={{ flexShrink: 0 }}
        />
      </View>
      <KeyValue
        label={t("common.labels.quantity")}
        value={`${formatQuantity(quantityValue, locale)} ${row.ingredient?.unit ?? ""}`}
      />
      <KeyValue label={t("common.labels.minStock")} value={formatQuantity(minimum, locale)} />
    </Card>
  );
});

/** Memoized ingredient picker row used by the adjustment sheet. */
const IngredientOption = memo(function IngredientOption({
  row,
  selected,
  onSelect,
}: {
  row: InventoryRecord;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const { locale } = useLocale();
  const handlePress = useCallback(() => onSelect(row.ingredientId), [onSelect, row.ingredientId]);
  return (
    <Button
      label={`${row.ingredient?.name ?? row.ingredientId} • ${formatQuantity(Number(row.quantity), locale)} ${row.ingredient?.unit ?? ""}`}
      variant={selected ? "primary" : "secondary"}
      onPress={handlePress}
    />
  );
});

export default function InventoryScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const { can } = useAccess();
  const { user } = useAuth();
  const canManage = can(ACTION_PERMISSIONS.manageInventory);
  const online = useOnlineStatus();
  const queryClient = useQueryClient();
  const inventory = useInventory();
  const branches = useBranches();
  const branchId = usePreferencesStore((state) => state.branchId);

  const [showForm, setShowForm] = useState(false);
  const [ingredientId, setIngredientId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<AlertTone>("info");

  const showNotice = useCallback((message: string, tone: AlertTone) => {
    setNotice(message);
    setNoticeTone(tone);
  }, []);

  const adjust = useMutation({
    mutationFn: (payload: unknown) => api.post(`${API_ROUTES.inventory}/adjust`, payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["inventory"] }),
  });

  const rows = useMemo(() => inventory.data ?? [], [inventory.data]);
  const renderRow = useCallback<ListRenderItem<InventoryRecord>>(
    ({ item }) => <InventoryRow row={item} />,
    [],
  );
  const handleSelectIngredient = useCallback((id: string) => setIngredientId(id), []);
  const renderIngredient = useCallback<ListRenderItem<InventoryRecord>>(
    ({ item }) => (
      <IngredientOption row={item} selected={ingredientId === item.ingredientId} onSelect={handleSelectIngredient} />
    ),
    [handleSelectIngredient, ingredientId],
  );
  const header = useMemo(
    () => (
      <>
        <ScreenTitle
          title={t("inventory.title")}
          subtitle={t("app.tagline")}
          eyebrow={t("app.name")}
          icon={<MaterialCommunityIcons name="package-variant-closed" size={22} color={colors.primary} />}
          action={
            <Can allowed={canManage}>
              <Button label={t("inventory.actions.adjust")} onPress={() => setShowForm(true)} />
            </Can>
          }
        />
        <SyncBanner />
        {notice ? <Alert tone={noticeTone} title={notice} /> : null}
        {inventory.isLoading || branches.isLoading ? (
          <LoadingState label={t("common.states.loading")} />
        ) : null}
        {inventory.isError ? (
          <ErrorState
            message={t("common.states.error")}
            description={t("common.states.offline")}
            retryLabel={t("common.actions.retry")}
            onRetry={() => void inventory.refetch()}
          />
        ) : null}
        {branches.isError ? (
          <ErrorState
            message={t("common.states.error")}
            description={t("common.states.offline")}
            retryLabel={t("common.actions.retry")}
            onRetry={() => void branches.refetch()}
          />
        ) : null}
      </>
    ),
    [branches, canManage, colors.primary, inventory, notice, noticeTone, t],
  );
  const empty = useMemo(() => <EmptyState message={t("common.states.empty")} />, [t]);
  const refreshControl = useMemo(
    () => <RefreshControl refreshing={inventory.isFetching} onRefresh={() => void inventory.refetch()} />,
    [inventory],
  );
  const formHeader = useMemo(
    () => (
      <>
        <ScreenTitle title={t("inventory.actions.adjust")} />
        {notice ? <Alert tone={noticeTone} title={notice} /> : null}
      </>
    ),
    [notice, noticeTone, t],
  );
  const submit = useCallback(async () => {
    if (!canManage) return;
    setNotice(null);
    const parsed = stockAdjustmentSchema.safeParse({
      branchId: resolveRequestBranchId(user?.branchId, branchId, branches.data?.[0]?.id) ?? "default",
      ingredientId,
      type: "ADJUSTMENT",
      quantity: Number(quantity),
      reason: reason || undefined,
    });
    if (!parsed.success) {
      showNotice(
        translateKnownMessage(
          locale,
          parsed.error.issues[0]?.message,
          "validation.stock.quantityNonZero",
        ),
        "danger",
      );
      return;
    }

    const operation = createOfflineOperation({
      type: "STOCK_ADJUSTMENT",
      payload: {
        branchId: parsed.data.branchId,
        ingredientId: parsed.data.ingredientId,
        type: parsed.data.type,
        quantity: parsed.data.quantity,
        reason: parsed.data.reason,
      },
    });

    if (online) {
      try {
        await adjust.mutateAsync(operation.payload);
        try {
          await useNotificationStore.getState().add({
            titleKey: "inventory.actions.adjust",
            ...(reason ? { bodySegments: [{ text: reason }] } : {}),
            kind: "stock",
          });
        } catch {
          // The adjustment is already saved; a failed local notification must not queue a duplicate.
        }
        showNotice(t("common.states.success"), "success");
        setShowForm(false);
        setQuantity("");
        setReason("");
        return;
      } catch (reason) {
        // A server-side validation error must be shown, never replayed offline.
        if (classifySyncFailure(reason) === "terminal") {
          showNotice(
            resolveLocalizedError(locale, reason, "api.errors.validationFailed"),
            "danger",
          );
          return;
        }
        // Network/5xx failures are safe to queue and replay with the idempotency key.
      }
    }

    try {
      await useOfflineStore.getState().enqueue(operation);
    } catch {
      showNotice(t("common.states.error"), "danger");
      return;
    }
    // The queue is persisted and replayed by the sync dispatcher, so the online
    // cache is deliberately left untouched until that replay succeeds.
    showNotice(t("pos.messages.offlineQueued"), "warning");
    setShowForm(false);
  }, [
    adjust,
    branchId,
    branches.data,
    canManage,
    ingredientId,
    locale,
    online,
    quantity,
    reason,
    showNotice,
    t,
    user?.branchId,
  ]);

  // Kept as a plain element so the save handler always sees the current form state.
  const formFooter = (
    <>
      <View style={{ height: 12 }} />
      <Input label={t("inventory.fields.adjustQuantity")} value={quantity} onChangeText={setQuantity} keyboardType="numeric" placeholder={t("inventory.fields.adjustQuantity")} />
      <Input label={t("common.labels.notes")} value={reason} onChangeText={setReason} placeholder={t("common.labels.notes")} />
      <Button label={t("common.actions.save")} onPress={() => void submit()} loading={adjust.isPending} />
      <View style={{ marginTop: 10 }}>
        <Button label={t("common.actions.cancel")} variant="ghost" onPress={() => setShowForm(false)} />
      </View>
    </>
  );

  return (
    <Screen scroll={false}>
      <FlatList
        data={rows}
        keyExtractor={inventoryKeyExtractor}
        renderItem={renderRow}
        initialNumToRender={10}
        windowSize={5}
        ListHeaderComponent={header}
        ListEmptyComponent={!inventory.isLoading && !inventory.isError ? empty : undefined}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
      <Modal visible={showForm} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowForm(false)}>
        <Screen scroll={false} keyboardAvoiding safeAreaEdges={["top", "bottom"]}>
          <FlatList
            data={rows}
            keyExtractor={inventoryKeyExtractor}
            renderItem={renderIngredient}
            initialNumToRender={8}
            windowSize={5}
            ListHeaderComponent={formHeader}
            ListFooterComponent={formFooter}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        </Screen>
      </Modal>
    </Screen>
  );
}
