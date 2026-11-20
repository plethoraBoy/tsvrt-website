import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useTranslation } from "react-i18next";
import { DataState, PageHeader } from "../components/ui/PageStates";

const controlClass =
  "rounded-xl border border-line bg-surface px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";

const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-50";

const primaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:-translate-y-px hover:shadow-lift disabled:pointer-events-none disabled:opacity-50";

function statusTone(status: string) {
  if (status === "COMPLETED" || status === "SERVED") return "border-success/30 bg-success/10 text-success";
  if (status === "CANCELLED") return "border-danger/30 bg-danger/10 text-danger";
  if (status === "READY" || status === "PREPARING") return "border-warning/30 bg-warning/10 text-warning";
  return "border-info/30 bg-info/10 text-info";
}

export default function OrdersPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const branchId = useAuthStore((s) => s.user?.branchId);
  const [status, setStatus] = useState("");
  const [payOrder, setPayOrder] = useState<any>(null);
  const [method, setMethod] = useState("CASH");
  const [amount, setAmount] = useState(0);
  const [invoice, setInvoice] = useState<any>(null);

  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["orders", branchId, status], queryFn: async () => (await api.get("/orders", { params: { branchId, status: status || undefined } })).data });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: any) => (await api.patch(`/orders/${id}/status`, { status })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });

  const pay = useMutation({
    mutationFn: async () => (await api.post("/payments", { orderId: payOrder.id, method, amount })).data,
    onSuccess: async () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      const inv = await api.get(`/orders/${payOrder.id}`);
      setInvoice(inv.data.invoice);
      alert("Payment recorded");
    },
  });

  const statuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED", "CANCELLED"];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.orders")}
        actions={
          <label className="flex items-center gap-2 text-xs font-medium text-muted">
            <span className="sr-only">{t("common.actions.search", { defaultValue: "Filter by status" })}</span>
            <select
              className={`${controlClass} py-1.5`}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label={t("common.status", { defaultValue: "Status" })}
            >
              <option value="">All</option>
              {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        }
      />

      {(isPending || isError) && (
        <DataState
          loading={isPending}
          error={isError}
          loadingLabel={t("common.states.loading", { defaultValue: "Loading…" })}
          errorLabel={t("orders.loadError", { defaultValue: "Could not load orders" })}
          retryLabel={t("common.actions.confirm", { defaultValue: "Try again" })}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !isError && (
        <div className="grid gap-3">
          {(data || []).map((o: any) => (
            <article key={o.id} className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-foreground tabular-nums">{o.orderNumber}</span>
                    <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted">({o.type})</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted tabular-nums">
                    <span>Table: {o.table?.number || "-"}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-foreground">₹{o.total.toFixed(2)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(o.createdAt).toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusTone(o.status)}`}>{o.status}</span>
                  <select
                    className={`${controlClass} py-1.5 text-xs`}
                    value={o.status}
                    onChange={(e) => updateStatus.mutate({ id: o.id, status: e.target.value })}
                    aria-label={t("common.status", { defaultValue: "Status" })}
                  >
                    {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {o.status !== "COMPLETED" && o.status !== "CANCELLED" && (
                    <button
                      type="button"
                      onClick={() => { setPayOrder(o); setAmount(o.total); setInvoice(null); }}
                      className={primaryButtonClass}
                    >
                      Pay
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
                    <span className="font-semibold tabular-nums">₹{it.total.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
          {!data?.length && (
            <DataState empty emptyLabel={t("common.states.noResults", { defaultValue: "Nothing found" })} />
          )}
        </div>
      )}

      {payOrder && (
        <div className="modal-backdrop" onClick={() => setPayOrder(null)}>
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md space-y-4 rounded-card border border-line bg-card p-5 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-foreground">Payment - {payOrder.orderNumber}</h2>
            <div className="rounded-xl border border-line bg-surface/60 px-3 py-2 text-sm text-muted">
              Total: <span className="font-semibold text-foreground tabular-nums">₹{payOrder.total.toFixed(2)}</span>
            </div>
            <select className={`${controlClass} w-full`} value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Payment method">
              {["CASH", "UPI", "CARD", "QR", "ONLINE"].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <input
              className={`${controlClass} w-full tabular-nums`}
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              aria-label="Amount"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setPayOrder(null)} className={`${secondaryButtonClass} flex-1`}>
                {t("common.cancel")}
              </button>
              <button type="button" onClick={() => pay.mutate()} disabled={pay.isPending} className={`${primaryButtonClass} flex-1`}>
                Record Payment
              </button>
            </div>
            {invoice && (
              <div className="space-y-1 border-t border-line pt-3 text-sm text-muted">
                <div>Invoice: {invoice.invoiceNumber}</div>
                <div className="tabular-nums">CGST: ₹{invoice.cgst.toFixed(2)} | SGST: ₹{invoice.sgst.toFixed(2)}</div>
                <button type="button" onClick={() => window.print()} className={`${secondaryButtonClass} mt-2 px-3 py-1.5 text-xs`}>
                  Print Receipt
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
