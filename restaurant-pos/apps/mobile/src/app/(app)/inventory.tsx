import { createOfflineOperation } from "@restaurant-pos/business-logic";
import { API_ROUTES } from "@restaurant-pos/configuration";
import { stockAdjustmentSchema } from "@restaurant-pos/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Modal, Text, TextInput, View } from "react-native";
import { Badge, Button, Card, EmptyState, KeyValue, LoadingState, Screen, ScreenTitle } from "@/components/ui";
import { SyncBanner } from "@/components/SyncBanner";
import { api } from "@/lib/api";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useBranches, useInventory } from "@/hooks/useApiQueries";
import { useNotificationStore } from "@/stores/notifications";
import { useOfflineStore } from "@/stores/offline";
import { usePreferencesStore } from "@/stores/preferences";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

export default function InventoryScreen() {
  const t = useT();
  const { colors } = useAppTheme();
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

  const adjust = useMutation({
    mutationFn: (payload: unknown) => api.post(`${API_ROUTES.inventory}/adjust`, payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["inventory"] }),
  });

  async function submit() {
    setNotice(null);
    const parsed = stockAdjustmentSchema.safeParse({
      branchId: branchId ?? branches.data?.[0]?.id ?? "default",
      ingredientId,
      type: "ADJUSTMENT",
      quantity: Number(quantity),
      reason: reason || undefined,
    });
    if (!parsed.success) {
      setNotice(t(parsed.error.issues[0]?.message ?? "validation.stock.quantityNonZero"));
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
        await useNotificationStore.getState().add({
          title: t("inventory.actions.adjust"),
          body: reason || undefined,
          kind: "stock",
        });
        setShowForm(false);
        setQuantity("");
        setReason("");
        return;
      } catch {
        // Queue below.
      }
    }
    await useOfflineStore.getState().enqueue(operation);
    setNotice(t("pos.messages.offlineQueued"));
    setShowForm(false);
  }

  return (
    <Screen onRefresh={() => void inventory.refetch()} refreshing={inventory.isFetching}>
      <ScreenTitle
        title={t("inventory.title")}
        action={<Button label={t("inventory.actions.adjust")} onPress={() => setShowForm(true)} />}
      />
      <SyncBanner />
      {notice ? <Text style={{ color: colors.success, marginBottom: 8 }}>{notice}</Text> : null}

      {inventory.isLoading ? <LoadingState /> : null}
      {!inventory.isLoading && (inventory.data ?? []).length === 0 ? (
        <EmptyState message={t("common.states.empty")} />
      ) : null}

      {(inventory.data ?? []).map((row) => {
        const quantityValue = Number(row.quantity);
        const minimum = Number(row.ingredient?.minStock ?? 0);
        const low = quantityValue <= minimum;
        return (
          <Card key={row.id}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: colors.foreground, fontWeight: "700" }}>
                {row.ingredient?.name ?? row.ingredientId}
              </Text>
              <Badge label={low ? t("inventory.alerts.lowStock") : t("menu.values.available")} tone={low ? "danger" : "success"} />
            </View>
            <KeyValue label={t("common.labels.quantity")} value={`${quantityValue} ${row.ingredient?.unit ?? ""}`} />
            <KeyValue label={t("common.labels.minStock")} value={String(minimum)} />
          </Card>
        );
      })}

      <Modal visible={showForm} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowForm(false)}>
        <Screen>
          <ScreenTitle title={t("inventory.actions.adjust")} />
          {(inventory.data ?? []).map((row) => (
            <Button
              key={row.id}
              label={`${row.ingredient?.name ?? row.ingredientId} • ${row.quantity} ${row.ingredient?.unit ?? ""}`}
              variant={ingredientId === row.ingredientId ? "primary" : "secondary"}
              onPress={() => setIngredientId(row.ingredientId)}
            />
          ))}
          <View style={{ height: 12 }} />
          <TextInput value={quantity} onChangeText={setQuantity} keyboardType="numeric" placeholder={t("inventory.fields.adjustQuantity")} placeholderTextColor={colors.mutedForeground} style={field(colors.border, colors.card, colors.foreground)} />
          <TextInput value={reason} onChangeText={setReason} placeholder={t("common.labels.notes")} placeholderTextColor={colors.mutedForeground} style={field(colors.border, colors.card, colors.foreground)} />
          <Button label={t("common.actions.save")} onPress={() => void submit()} loading={adjust.isPending} />
          <View style={{ marginTop: 10 }}>
            <Button label={t("common.actions.cancel")} variant="ghost" onPress={() => setShowForm(false)} />
          </View>
        </Screen>
      </Modal>
    </Screen>
  );
}

function field(border: string, background: string, foreground: string) {
  return {
    height: 44,
    borderWidth: 1,
    borderColor: border,
    backgroundColor: background,
    borderRadius: 10,
    color: foreground,
    paddingHorizontal: 12,
    marginBottom: 10,
  };
}
