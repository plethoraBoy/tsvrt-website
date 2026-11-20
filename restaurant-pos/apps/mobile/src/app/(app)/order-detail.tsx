import { createOfflineOperation, createUuid } from "@restaurant-pos/business-logic";
import { PAYMENT_METHOD_LABEL_KEYS } from "@restaurant-pos/shared";
import { PAYMENT_METHODS, type PaymentMethod } from "@restaurant-pos/types";
import { recordPaymentSchema, type RecordPaymentInput } from "@restaurant-pos/validation";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { Badge, Button, Card, EmptyState, KeyValue, LoadingState, Screen, ScreenTitle, SectionTitle, Segmented } from "@/components/ui";
import { SyncBanner } from "@/components/SyncBanner";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useOrderPayments, useOrders, useRecordPayment, useUpdateOrderStatus } from "@/hooks/useApiQueries";
import { formatMoney } from "@/lib/money";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useNotificationStore } from "@/stores/notifications";
import { useOfflineStore } from "@/stores/offline";

export default function OrderDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id ?? "";
  const t = useT();
  const { locale } = useLocale();
  const { colors, radii } = useAppTheme();
  const online = useOnlineStatus();

  const orders = useOrders();
  const payments = useOrderPayments(id);
  const recordPayment = useRecordPayment();
  const updateStatus = useUpdateOrderStatus();

  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [amount, setAmount] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const order = orders.data?.find((entry) => entry.id === id);
  const totalMinor = order ? Math.round(Number(order.total) * 100) : 0;

  async function pay() {
    const parsed = recordPaymentSchema.safeParse({
      orderId: id,
      method,
      amountMinor: amount ? Math.round(Number(amount) * 100) : totalMinor,
      idempotencyKey: createUuid(),
    });
    if (!parsed.success) {
      setNotice(t(parsed.error.issues[0]?.message ?? "validation.payment.amountRequired"));
      return;
    }

    const input: RecordPaymentInput = parsed.data;
    const operation = createOfflineOperation({
      type: "RECORD_PAYMENT",
      payload: input,
      idempotencyKey: input.idempotencyKey,
    });

    if (online) {
      try {
        await recordPayment.mutateAsync(input);
        await useNotificationStore.getState().add({
          title: t("notifications.paymentRecorded"),
          body: order?.orderNumber,
          kind: "payment",
        });
        setNotice(t("orders.paymentRecorded"));
        setAmount("");
        return;
      } catch {
        // Fall through to the offline queue.
      }
    }

    await useOfflineStore.getState().enqueue(operation);
    await useNotificationStore.getState().add({
      title: t("notifications.paymentRecorded"),
      body: t("common.states.offline"),
      kind: "payment",
    });
    setNotice(t("pos.messages.offlineQueued"));
    setAmount("");
  }

  return (
    <Screen>
      <ScreenTitle title={t("orders.paymentTitle", { orderNumber: order?.orderNumber ?? id })} />
      <SyncBanner />
      {notice ? <Text style={{ color: colors.success, marginBottom: 10 }}>{notice}</Text> : null}

      {orders.isLoading ? <LoadingState /> : null}
      {!orders.isLoading && !order ? <EmptyState message={t("orders.noOrders")} /> : null}

      {order ? (
        <>
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: colors.foreground, fontSize: 17, fontWeight: "700" }}>
                {order.orderNumber}
              </Text>
              <Badge label={t(`orders.statuses.${order.status}`)} tone="info" />
            </View>
            <KeyValue label={t("common.labels.table")} value={order.table?.number ?? t("dashboard.none")} />
            <KeyValue label={t("common.labels.date")} value={new Date(order.createdAt).toLocaleString(locale === "ta" ? "ta-IN" : "en-IN")} />
            <KeyValue label={t("common.labels.total")} value={formatMoney(totalMinor, locale)} />
            <KeyValue label={t("common.labels.items")} value={String(order.items?.length ?? 0)} />
          </Card>

          <SectionTitle title={t("settings.sections.general")} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            <Button
              label={t("orders.statuses.ACCEPTED")}
              variant="secondary"
              onPress={() => void updateStatus.mutateAsync({ orderId: id, status: "ACCEPTED" })}
            />
            <Button
              label={t("orders.statuses.SERVED")}
              variant="secondary"
              onPress={() => void updateStatus.mutateAsync({ orderId: id, status: "SERVED" })}
            />
            <Button
              label={t("orders.statuses.COMPLETED")}
              variant="secondary"
              onPress={() => void updateStatus.mutateAsync({ orderId: id, status: "COMPLETED" })}
            />
          </View>

          <SectionTitle title={t("orders.recordPayment")} />
          <Card>
            <Text style={{ color: colors.mutedForeground, fontSize: 12, marginBottom: 8 }}>
              {t("common.labels.amount")}
            </Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder={(totalMinor / 100).toFixed(2)}
              placeholderTextColor={colors.mutedForeground}
              style={{
                height: 44,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radii.md,
                paddingHorizontal: 12,
                color: colors.foreground,
                marginBottom: 12,
              }}
            />
            <Segmented
              options={PAYMENT_METHODS.map((value) => ({
                label: t(PAYMENT_METHOD_LABEL_KEYS[value]),
                value,
              }))}
              value={method}
              onChange={setMethod}
            />
            <Button
              label={t("common.actions.recordPayment")}
              onPress={() => void pay()}
              loading={recordPayment.isPending}
            />
          </Card>

          <SectionTitle title={t("reports.types.payments")} />
          <Card>
            {payments.data?.length ? (
              payments.data.map((payment, index) => (
                <KeyValue
                  key={String(payment.id ?? index)}
                  label={t(`orders.methods.${String(payment.method ?? "CASH")}`)}
                  value={formatMoney(Math.round(Number(payment.amount) * 100), locale)}
                />
              ))
            ) : (
              <EmptyState message={t("common.states.empty")} />
            )}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
