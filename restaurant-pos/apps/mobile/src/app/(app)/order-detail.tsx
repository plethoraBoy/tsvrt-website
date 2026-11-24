import { MaterialCommunityIcons } from "@expo/vector-icons";
import { createOfflineOperation } from "@restaurant-pos/business-logic";
import { formatDateTime, PAYMENT_METHOD_LABEL_KEYS } from "@restaurant-pos/shared";
import { PAYMENT_METHODS, type OrderStatus, type PaymentMethod } from "@restaurant-pos/types";
import { recordPaymentSchema, type RecordPaymentInput } from "@restaurant-pos/validation";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import {
  Alert,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Input,
  KeyValue,
  LoadingState,
  Screen,
  ScreenTitle,
  SectionTitle,
  Segmented,
  type AlertTone,
} from "@/components/ui";
import { SyncBanner } from "@/components/SyncBanner";
import { Can } from "@/components/designSystem";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useOrderPayments, useOrders, useRecordPayment, useUpdateOrderStatus } from "@/hooks/useApiQueries";
import { ACTION_PERMISSIONS } from "@/lib/access";
import { translateKnownMessage } from "@/lib/messages";
import { formatMoney } from "@/lib/money";
import { capPaymentAmountMinor, outstandingAmountMinor } from "@/lib/paymentAmount";
import { createPaymentKey } from "@/lib/paymentIdempotency";
import { classifySyncFailure } from "@/lib/syncErrors";
import { useAccess } from "@/providers/AccessProvider";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useLocalOrdersStore } from "@/stores/localOrders";
import { useNotificationStore } from "@/stores/notifications";
import { useOfflineStore } from "@/stores/offline";

function statusTone(status: OrderStatus): "success" | "warning" | "danger" | "info" | "neutral" {
  if (status === "COMPLETED" || status === "SERVED") return "success";
  if (status === "PENDING" || status === "ACCEPTED") return "warning";
  if (status === "CANCELLED") return "danger";
  if (status === "READY") return "info";
  return "neutral";
}

export default function OrderDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id ?? "";
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const { can } = useAccess();
  const canRecordPayment = can(ACTION_PERMISSIONS.recordPayment);
  const canUpdateOrder = can(ACTION_PERMISSIONS.updateOrder);
  const online = useOnlineStatus();

  const orders = useOrders();
  const payments = useOrderPayments(id);
  const recordPayment = useRecordPayment();
  const updateStatus = useUpdateOrderStatus();

  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [amount, setAmount] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<AlertTone>("success");

  // Offline-created orders exist only in the on-device order cache. Their ids
  // match the CREATE_ORDER operations in the offline queue, so falling back to
  // the cached order makes those queued orders readable here too.
  const cachedOrder = useLocalOrdersStore((state) => state.orders.find((entry) => entry.id === id));
  const order =
    orders.data?.find((entry) => entry.id === id) ??
    (cachedOrder
      ? {
          id: cachedOrder.id,
          orderNumber: cachedOrder.orderNumber,
          status: cachedOrder.status,
          total: cachedOrder.totalMinor / 100,
          createdAt: cachedOrder.createdAt,
          table: cachedOrder.tableNumber ? { number: cachedOrder.tableNumber } : null,
          items: Array.from({ length: cachedOrder.itemCount }, () => ({}) as Record<string, unknown>),
        }
      : undefined);
  const totalMinor = order ? Math.round(Number(order.total) * 100) : 0;
  const outstandingMinor = outstandingAmountMinor(totalMinor, payments.data);

  function showNotice(message: string, tone: AlertTone = "success") {
    setNotice(message);
    setNoticeTone(tone);
  }

  async function pay() {
    if (!canRecordPayment) return;
    const requestedMinor = amount ? Math.round(Number(amount) * 100) : outstandingMinor;
    const amountMinor = capPaymentAmountMinor(requestedMinor, outstandingMinor);
    const parsed = recordPaymentSchema.safeParse({
      orderId: id,
      method,
      amountMinor,
      idempotencyKey: createPaymentKey(),
    });
    if (!parsed.success) {
      showNotice(
        translateKnownMessage(
          locale,
          parsed.error.issues[0]?.message,
          "validation.payment.amountRequired",
        ),
        "warning",
      );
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
          titleKey: "notifications.paymentRecorded",
          ...(order?.orderNumber ? { bodySegments: [{ text: order.orderNumber }] } : {}),
          kind: "payment",
        });
        showNotice(t("orders.paymentRecorded"));
        setAmount("");
        return;
      } catch (error) {
        // A rejected payment (4xx/validation/conflict) must not be queued with a
        // fresh key; the operator needs the money and the cart kept intact.
        if (classifySyncFailure(error) === "terminal") {
          showNotice(t("pos.messages.orderFailed"), "danger");
          return;
        }
        // Transport/server failures fall through to the offline queue with the
        // same idempotency key so a retry cannot double-charge.
        showNotice(t("pos.messages.offlineQueued"), "warning");
      }
    }

    try {
      await useOfflineStore.getState().enqueue(operation);
      await useNotificationStore.getState().add({
        titleKey: "notifications.paymentRecorded",
        bodyKey: "common.states.offline",
        kind: "payment",
      });
      showNotice(t("pos.messages.offlineQueued"), "warning");
      setAmount("");
    } catch {
      showNotice(t("common.states.error"), "danger");
    }
  }

  async function changeStatus(status: "ACCEPTED" | "SERVED" | "COMPLETED") {
    if (!canUpdateOrder) return;
    try {
      await updateStatus.mutateAsync({ orderId: id, status });
      showNotice(t(`orders.statuses.${status}`));
    } catch {
      showNotice(t("common.states.error"), "danger");
    }
  }

  return (
    <Screen keyboardAvoiding>
      <ScreenTitle
        title={t("orders.paymentTitle", { orderNumber: order?.orderNumber ?? id })}
        eyebrow={t("app.name")}
        icon={<MaterialCommunityIcons name="cash-register" size={22} color={colors.primary} />}
      />
      <SyncBanner />
      {notice ? <Alert tone={noticeTone} title={notice} /> : null}

      {orders.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
      {orders.isError ? (
        <ErrorState
          message={t("common.states.error")}
          description={t("common.states.offline")}
          retryLabel={t("common.actions.retry")}
          onRetry={() => void orders.refetch()}
        />
      ) : null}
      {!orders.isLoading && !orders.isError && !order ? <EmptyState message={t("orders.noOrders")} /> : null}

      {order ? (
        <>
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
              <Text
                style={{ color: colors.foreground, fontSize: 17, fontWeight: "700", flexShrink: 1, minWidth: 0 }}
                numberOfLines={1}
              >
                {order.orderNumber}
              </Text>
              <Chip
                label={t(`orders.statuses.${order.status}`)}
                tone={statusTone(order.status)}
                dot
                style={{ flexShrink: 0 }}
              />
            </View>
            <KeyValue label={t("common.labels.table")} value={order.table?.number ?? t("dashboard.none")} />
            <KeyValue label={t("common.labels.date")} value={formatDateTime(order.createdAt, locale)} />
            <KeyValue label={t("common.labels.total")} value={formatMoney(totalMinor, locale)} />
            <KeyValue label={t("common.labels.items")} value={String(order.items?.length ?? 0)} />
          </Card>

          <Can allowed={canUpdateOrder}>
            <SectionTitle title={t("orders.details")} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
              <Button
                label={t("orders.statuses.ACCEPTED")}
                variant="secondary"
                disabled={updateStatus.isPending}
                onPress={() => void changeStatus("ACCEPTED")}
              />
              <Button
                label={t("orders.statuses.SERVED")}
                variant="secondary"
                disabled={updateStatus.isPending}
                onPress={() => void changeStatus("SERVED")}
              />
              <Button
                label={t("orders.statuses.COMPLETED")}
                variant="secondary"
                disabled={updateStatus.isPending}
                onPress={() => void changeStatus("COMPLETED")}
              />
            </View>
          </Can>

          <Can allowed={canRecordPayment}>
            <SectionTitle title={t("orders.recordPayment")} />
          <Card>
            <KeyValue label={t("receipt.labels.balance")} value={formatMoney(outstandingMinor, locale)} />
            <Input
              label={t("common.labels.amount")}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              accessibilityLabel={t("common.labels.amount")}
              placeholder={(outstandingMinor / 100).toFixed(2)}
            />
            <Segmented
              options={PAYMENT_METHODS.map((value) => ({
                label: t(PAYMENT_METHOD_LABEL_KEYS[value]),
                value,
              }))}
              value={method}
              onChange={setMethod}
              variant="primary"
            />
            <Button
              label={t("common.actions.recordPayment")}
              onPress={() => void pay()}
              loading={recordPayment.isPending}
            />
          </Card>
          </Can>

          <SectionTitle title={t("reports.types.payments")} />
          <Card>
            {payments.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
            {payments.isError ? (
              <ErrorState
                message={t("common.states.error")}
                description={t("common.states.offline")}
                retryLabel={t("common.actions.retry")}
                onRetry={() => void payments.refetch()}
              />
            ) : null}
            {!payments.isLoading && !payments.isError && (payments.data?.length ?? 0) === 0 ? (
              <EmptyState message={t("common.states.empty")} />
            ) : null}
            {payments.data?.length
              ? payments.data.map((payment, index) => (
                  <KeyValue
                    key={String(payment.id ?? index)}
                    label={t(`orders.methods.${String(payment.method ?? "CASH")}`)}
                    value={formatMoney(Math.round(Number(payment.amount) * 100), locale)}
                  />
                ))
              : null}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
