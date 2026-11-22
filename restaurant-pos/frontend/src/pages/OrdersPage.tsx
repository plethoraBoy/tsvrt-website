import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { resolveApiMessage } from "@restaurant-pos/shared";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useLocaleStore } from "../store/localeStore";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle } from "lucide-react";
import { DataState, PageHeader } from "../components/ui/PageStates";
import { useFormatters } from "../lib/format";
import { localizeEnum } from "../lib/localizeEnum";

const controlClass = "control-input";

const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-50";

const primaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:shadow-lift disabled:pointer-events-none disabled:opacity-50";

function statusTone(status: string) {
  if (status === "COMPLETED" || status === "SERVED") return "status-success";
  if (status === "CANCELLED") return "status-danger";
  if (status === "READY" || status === "PREPARING") return "status-warning";
  return "status-info";
}

export default function OrdersPage() {
  const { t } = useTranslation();
  const locale = useLocaleStore((state) => state.locale);
  const { money, dateTime } = useFormatters();
  const qc = useQueryClient();
  const branchId = useAuthStore((s) => s.user?.branchId);
  const [status, setStatus] = useState("");
  const [payOrder, setPayOrder] = useState<any>(null);
  const [method, setMethod] = useState("CASH");
  const [amount, setAmount] = useState(0);
  const [invoice, setInvoice] = useState<any>(null);
  const [banner, setBanner] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const { data, isPending, error, refetch } = useQuery({ queryKey: ["orders", branchId, status], queryFn: async () => (await api.get("/orders", { params: { branchId, status: status || undefined } })).data });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: any) => (await api.patch(`/orders/${id}/status`, { status })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
    onError: (mutationError) => setBanner({ kind: "error", text: resolveApiMessage(locale, mutationError) }),
  });

  const pay = useMutation({
    mutationFn: async () => (await api.post("/payments", { orderId: payOrder.id, method, amount })).data,
    onSuccess: async () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      const inv = await api.get(`/orders/${payOrder.id}`);
      setInvoice(inv.data.invoice);
      setBanner({ kind: "success", text: t("orders.paymentRecorded") });
    },
    onError: (mutationError) => setBanner({ kind: "error", text: resolveApiMessage(locale, mutationError) }),
  });

  const statuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED", "CANCELLED"];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.orders")}
        actions={
          <label className="flex items-center gap-2 text-xs font-medium text-muted">
            <span className="sr-only">{t("common.actions.filter")} {t("common.labels.status")}</span>
            <select
              className={`${controlClass} h-8 py-1.5`}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label={`${t("common.actions.filter")} ${t("common.labels.status")}`}
            >
              <option value="">{t("orders.all")}</option>
              {statuses.map((s) => (
                <option key={s} value={s}>{localizeEnum(t, "orders.statuses", s)}</option>
              ))}
            </select>
          </label>
        }
      />

      {banner && (
        <div
          role={banner.kind === "error" ? "alert" : "status"}
          className={`alert ${banner.kind === "error" ? "alert-danger" : "alert-success"} justify-center font-medium`}
        >
          {banner.kind === "error" ? <AlertCircle size={16} aria-hidden="true" /> : <CheckCircle size={16} aria-hidden="true" />}
          <span>{banner.text}</span>
          <button type="button" className="ml-2 underline" onClick={() => setBanner(null)} aria-label={t("a11y.dismiss")}>
            {t("a11y.dismiss")}
          </button>
        </div>
      )}

      {(isPending || error) && (
        <DataState
          loading={isPending}
          error={error}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !error && (
        <div className="grid gap-3">
          {(data || []).map((o: any) => (
            <article key={o.id} className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-foreground tabular-nums">{o.orderNumber}</span>
                    <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted">
                      ({localizeEnum(t, "orders.types", o.type)})
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted tabular-nums">
                    <span>{t("common.labels.table")}: {o.table?.number || "-"}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-foreground">{money(o.total)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{dateTime(o.createdAt)}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`status-badge px-2.5 py-1 ${statusTone(o.status)}`}>
                    {localizeEnum(t, "orders.statuses", o.status)}
                  </span>
                  <select
                    className={`${controlClass} h-8 py-1.5 text-xs`}
                    value={o.status}
                    onChange={(e) => updateStatus.mutate({ id: o.id, status: e.target.value })}
                    aria-label={t("common.labels.status")}
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>{localizeEnum(t, "orders.statuses", s)}</option>
                    ))}
                  </select>
                  {o.status !== "COMPLETED" && o.status !== "CANCELLED" && (
                    <button
                      type="button"
                      onClick={() => { setPayOrder(o); setAmount(o.total); setInvoice(null); }}
                      className={primaryButtonClass}
                    >
                      {t("common.actions.pay")}
                    </button>
                  )}
                </div>
              </div>
              <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
                {o.items?.map((it: any) => (
                  <li key={it.id} className="flex items-center justify-between gap-3 text-muted">
                    <span className="text-foreground">
                      {it.menuItem?.name} x{it.quantity} {it.variantName && `(${it.variantName})`}
                    </span>
                    <span className="font-semibold tabular-nums">{money(it.total)}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
          {!data?.length && <DataState empty />}
        </div>
      )}

      {payOrder && (
        <div className="modal-backdrop" onClick={() => setPayOrder(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("orders.paymentTitle", { orderNumber: payOrder.orderNumber })}
            className="w-full max-w-md space-y-4 rounded-card border border-line bg-card p-5 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-foreground">
              {t("orders.paymentTitle", { orderNumber: payOrder.orderNumber })}
            </h2>
            <div className="rounded-xl border border-line bg-surface/60 px-3 py-2 text-sm text-muted">
              {t("common.labels.total")}: <span className="font-semibold text-foreground tabular-nums">{money(payOrder.total)}</span>
            </div>
            <select className={`${controlClass} w-full`} value={method} onChange={(e) => setMethod(e.target.value)} aria-label={t("common.labels.method")}>
              {["CASH", "UPI", "CARD", "QR", "ONLINE"].map((m) => (
                <option key={m} value={m}>{localizeEnum(t, "orders.methods", m)}</option>
              ))}
            </select>
            <input
              className={`${controlClass} w-full tabular-nums`}
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              aria-label={t("common.labels.amount")}
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setPayOrder(null)} className={`${secondaryButtonClass} flex-1`}>
                {t("common.actions.cancel")}
              </button>
              <button type="button" onClick={() => pay.mutate()} disabled={pay.isPending} className={`${primaryButtonClass} flex-1`}>
                {t("orders.recordPayment")}
              </button>
            </div>
            {invoice && (
              <div className="space-y-1 border-t border-line pt-3 text-sm text-muted">
                <div>{t("orders.invoice")}: {invoice.invoiceNumber}</div>
                <div className="tabular-nums">
                  {t("orders.cgst")}: {money(invoice.cgst)} | {t("orders.sgst")}: {money(invoice.sgst)}
                </div>
                <button type="button" onClick={() => window.print()} className={`${secondaryButtonClass} mt-2 px-3 py-1.5 text-xs`}>
                  {t("orders.printReceipt")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
