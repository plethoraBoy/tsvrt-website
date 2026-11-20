"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { CircleX } from "lucide-react";
import {
  ConfirmationDialog,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Tooltip,
  useToast,
} from "@restaurant-pos/ui";
import api from "@/lib/api";
import { useDateTime, useMoney } from "@/lib/format";
import { useAuthStore } from "@/store/authStore";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/common/PageStates";
import { DialogActions } from "@/components/common/DialogActions";

const statuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED", "CANCELLED"] as const;
const methods = ["CASH", "UPI", "CARD", "QR", "ONLINE"] as const;

type OrderStatus = (typeof statuses)[number];
type PaymentMethod = (typeof methods)[number];

interface OrderItemRecord {
  id: string;
  quantity: number;
  variantName?: string | null;
  total: string | number;
  menuItem?: { name?: string | null } | null;
}

interface OrderRecord {
  id: string;
  orderNumber: string;
  type: string;
  status: string;
  total: string | number;
  createdAt: string;
  table?: { number?: string | number | null } | null;
  items?: OrderItemRecord[] | null;
}

interface InvoiceRecord {
  invoiceNumber: string;
  cgst: string | number;
  sgst: string | number;
}

const statusTone: Record<string, string> = {
  PENDING: "border-warning/30 bg-warning/10 text-warning",
  ACCEPTED: "border-info/30 bg-info/10 text-info",
  PREPARING: "border-accent/30 bg-accent/10 text-accent",
  READY: "border-gold/30 bg-gold/10 text-gold",
  SERVED: "border-primary/30 bg-primary/10 text-primary",
  COMPLETED: "border-success/30 bg-success/10 text-success",
  CANCELLED: "border-danger/30 bg-danger/10 text-danger",
};

const railTone: Record<string, string> = {
  PENDING: "bg-warning",
  ACCEPTED: "bg-info",
  PREPARING: "bg-accent",
  READY: "bg-gold",
  SERVED: "bg-primary",
  COMPLETED: "bg-success",
  CANCELLED: "bg-danger",
};

const activeChipClass = "chip chip-active text-xs";
const chipClass =
  "chip text-xs transition hover:border-primary/40 hover:text-primary sm:text-sm";

function toneFor(status: string): string {
  return statusTone[status] ?? "border-line bg-surface text-muted";
}

function railFor(status: string): string {
  return railTone[status] ?? "bg-primary";
}

export default function OrdersPage() {
  const t = useTranslations();
  const { toast } = useToast();
  const money = useMoney();
  const formatDateTime = useDateTime();
  const queryClient = useQueryClient();
  const branchId = useAuthStore((state) => state.user?.branchId);
  const [status, setStatus] = useState("");
  const [payOrder, setPayOrder] = useState<OrderRecord | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [amount, setAmount] = useState(0);
  const [invoice, setInvoice] = useState<InvoiceRecord | null>(null);
  const [cancelOrder, setCancelOrder] = useState<OrderRecord | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["orders", branchId, status],
    queryFn: async () =>
      (await api.get<OrderRecord[]>("/orders", { params: { branchId, status: status || undefined } })).data,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status: nextStatus }: { id: string; status: string }) =>
      (await api.patch(`/orders/${id}/status`, { status: nextStatus })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });

  const pay = useMutation({
    mutationFn: async () => {
      if (!payOrder) throw new Error("Missing order for payment");
      return (await api.post("/payments", { orderId: payOrder.id, method, amount })).data;
    },
    onSuccess: async () => {
      if (!payOrder) return;
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      const response = await api.get<{ invoice?: InvoiceRecord | null }>(`/orders/${payOrder.id}`);
      setInvoice(response.data.invoice ?? null);
      toast({ title: t("orders.paymentRecorded"), tone: "success" });
    },
  });

  const requestStatusChange = (order: OrderRecord, nextStatus: string) => {
    if (nextStatus === "CANCELLED") {
      setCancelOrder(order);
      return;
    }
    updateStatus.mutate({ id: order.id, status: nextStatus });
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <div className="flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-end lg:justify-between">
        <h1 className="page-title">{t("orders.title")}</h1>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={t("common.labels.status")}
        >
          <button
            type="button"
            onClick={() => setStatus("")}
            className={!status ? activeChipClass : chipClass}
            aria-pressed={!status}
          >
            {t("orders.all")}
          </button>
          {statuses.map((value) => (
            <button
              type="button"
              key={value}
              onClick={() => setStatus(value)}
              className={status === value ? activeChipClass : chipClass}
              aria-pressed={status === value}
            >
              {t(`orders.statuses.${value}`)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? <LoadingSkeleton label={t("common.states.loading")} /> : null}
      {isError ? <ErrorState label={t("common.states.error")} /> : null}

      <div className="grid gap-3 xl:grid-cols-2">
        {(data || []).map((order) => (
          <div
            key={order.id}
            className="card relative overflow-hidden p-4 transition duration-200 hover:-translate-y-px hover:border-primary/40 hover:shadow-lift"
          >
            <span className={`absolute inset-y-0 left-0 w-1 ${railFor(order.status)}`} aria-hidden="true" />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold tabular-nums">{order.orderNumber}</span>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted">
                    {t(`orders.types.${order.type}`)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                  <span className="tabular-nums">
                    {t("common.labels.table")}: {order.table?.number || t("dashboard.none")}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {money(Number(order.total || 0))}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatDateTime(order.createdAt)}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center rounded-full border px-2 py-1 text-xs font-semibold ${toneFor(order.status)}`}>
                  {t(`orders.statuses.${order.status}`)}
                </span>
                <select
                  className="control-input min-w-36 text-xs"
                  value={order.status}
                  aria-label={t("common.labels.status")}
                  onChange={(event) =>
                    requestStatusChange(order, event.target.value as OrderStatus)
                  }
                >
                  {statuses.map((value) => (
                    <option key={value} value={value}>
                      {t(`orders.statuses.${value}`)}
                    </option>
                  ))}
                </select>
                {order.status !== "COMPLETED" && order.status !== "CANCELLED" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setPayOrder(order);
                        setAmount(Number(order.total || 0));
                        setInvoice(null);
                      }}
                      className="btn-primary px-3 py-2 text-xs"
                    >
                      {t("common.actions.pay")}
                    </button>
                    <Tooltip content={t("orders.statuses.CANCELLED")}>
                      <button
                        type="button"
                        aria-label={t("orders.statuses.CANCELLED")}
                        onClick={() => setCancelOrder(order)}
                        className="btn-secondary grid size-9 place-items-center p-0"
                      >
                        <CircleX size={16} aria-hidden="true" />
                      </button>
                    </Tooltip>
                  </>
                ) : null}
              </div>
            </div>
            <ul className="mt-3 divide-y divide-line/70 text-sm">
              {(order.items || []).map((item) => (
                <li key={item.id} className="flex justify-between gap-3 py-1.5">
                  <span className="text-foreground">
                    {item.menuItem?.name} x{item.quantity}{" "}
                    {item.variantName && `(${item.variantName})`}
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {money(Number(item.total || 0))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {!isLoading && !data?.length && !isError ? (
          <EmptyState label={t("orders.noOrders")} />
        ) : null}
      </div>

      <Dialog
        open={payOrder !== null}
        onOpenChange={(open) => {
          if (!open) setPayOrder(null);
        }}
      >
        <DialogContent closeLabel={t("common.actions.close")}>
          <DialogHeader>
            <DialogTitle>
              {t("orders.paymentTitle", { orderNumber: payOrder?.orderNumber ?? "" })}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted tabular-nums">
            {t("common.labels.total")}: {money(Number(payOrder?.total || 0))}
          </p>
          <select
            className="control-input"
            value={method}
            aria-label={t("common.labels.method")}
            onChange={(event) => setMethod(event.target.value as PaymentMethod)}
          >
            {methods.map((value) => (
              <option key={value} value={value}>
                {t(`orders.methods.${value}`)}
              </option>
            ))}
          </select>
          <input
            className="control-input tabular-nums"
            type="number"
            value={amount}
            aria-label={t("common.labels.amount")}
            onChange={(event) => setAmount(Number(event.target.value))}
          />
          <DialogActions
            cancelLabel={t("common.actions.cancel")}
            confirmLabel={t("orders.recordPayment")}
            onCancel={() => setPayOrder(null)}
            onConfirm={() => pay.mutate()}
            disabled={pay.isPending}
          />
          {invoice ? (
            <div className="space-y-2 border-t border-line pt-3 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-muted">{t("orders.invoice")}</span>
                <span className="font-semibold tabular-nums">{invoice.invoiceNumber}</span>
              </div>
              <div className="flex flex-wrap gap-x-3 text-muted tabular-nums">
                <span>{t("orders.cgst")}: {money(Number(invoice.cgst || 0))}</span>
                <span>{t("orders.sgst")}: {money(Number(invoice.sgst || 0))}</span>
              </div>
              <button type="button" onClick={() => window.print()} className="btn-secondary">
                {t("orders.printReceipt")}
              </button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={cancelOrder !== null}
        onOpenChange={(open) => {
          if (!open) setCancelOrder(null);
        }}
        title={t("orders.cancelTitle")}
        description={t("orders.cancelDescription")}
        confirmLabel={t("common.actions.confirm")}
        cancelLabel={t("common.actions.cancel")}
        closeLabel={t("common.actions.close")}
        onConfirm={() => {
          if (cancelOrder) {
            updateStatus.mutate({ id: cancelOrder.id, status: "CANCELLED" });
          }
        }}
      />
    </div>
  );
}
