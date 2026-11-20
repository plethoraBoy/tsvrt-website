"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import api from "@/lib/api";
import { toDecimalNumber } from "@/lib/inventory/decimal";
import {
  addReceiptMarker,
  buildReceiveLines,
  defaultReceiveQuantity,
  receiptMarkerKey,
  type ReceiveLine,
  type ReceiveOutcome,
} from "@/lib/inventory/receiving";
import type { PurchaseOrderRecord } from "@/lib/inventory/types";
import { useReceiptMarkers } from "@/components/inventory/useReceiptMarkers";

interface PurchaseOrderReceivePanelProps {
  orders: readonly PurchaseOrderRecord[];
  branchId?: string;
  loading?: boolean;
  error?: boolean;
}

interface ReceiveVariables {
  orderId: string;
  marker: string;
  lines: ReceiveLine[];
}

const OUTCOME_CLASS: Record<ReceiveOutcome["kind"], string> = {
  success: "border-emerald-500 bg-emerald-50 text-emerald-800",
  skipped: "border-amber-500 bg-amber-50 text-amber-800",
  failure: "border-red-500 bg-red-50 text-red-800",
};

export default function PurchaseOrderReceivePanel({
  orders,
  branchId,
  loading = false,
  error = false,
}: PurchaseOrderReceivePanelProps) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [outcome, setOutcome] = useState<ReceiveOutcome | null>(null);
  const markers = useReceiptMarkers();

  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedOrderId),
    [orders, selectedOrderId],
  );
  const selectedMarker =
    branchId && selectedOrder ? receiptMarkerKey(branchId, selectedOrder.id) : "";
  const alreadyReceived = selectedMarker.length > 0 && markers.has(selectedMarker);

  const receive = useMutation({
    mutationFn: async ({ orderId, lines }: ReceiveVariables) => {
      for (const line of lines) {
        await api.post("/ingredients/inventory/adjust", {
          branchId,
          ingredientId: line.ingredientId,
          quantity: line.quantity,
          type: "RECEIPT",
          reason: orderId,
        });
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      addReceiptMarker(variables.marker);
      setOutcome({
        kind: "success",
        lineCount: variables.lines.length,
        quantity: variables.lines.reduce((total, line) => total + line.quantity, 0),
      });
    },
    onError: (receiveError) => {
      setOutcome({
        kind: "failure",
        reason: "api-error",
        detail: receiveError.message || t("common.states.error"),
      });
    },
  });

  function outcomeMessage(value: ReceiveOutcome): string {
    switch (value.kind) {
      case "success":
        return t("inventory.receiving.messages.success", {
          lineCount: value.lineCount,
          quantity: value.quantity,
        });
      case "skipped":
        return t("inventory.receiving.messages.alreadyReceived");
      case "failure":
        switch (value.reason) {
          case "missing-branch":
            return t("inventory.receiving.messages.missingBranch");
          case "no-order":
            return t("inventory.receiving.messages.noOrder");
          case "no-lines":
            return t("inventory.receiving.messages.noLines");
          case "invalid-quantity":
            return t("inventory.receiving.messages.invalidQuantity", {
              item: value.detail ?? "",
            });
          case "api-error":
            return t("inventory.receiving.messages.failure", {
              detail: value.detail ?? t("common.states.error"),
            });
          default:
            return t("common.states.error");
        }
    }
  }

  function handleReceive() {
    if (!branchId) {
      setOutcome({ kind: "failure", reason: "missing-branch" });
      return;
    }
    if (!selectedOrder) {
      setOutcome({ kind: "failure", reason: "no-order" });
      return;
    }
    if (alreadyReceived) {
      setOutcome({ kind: "skipped", reason: "already-received" });
      return;
    }

    const built = buildReceiveLines(selectedOrder, drafts);
    if (!built.ok) {
      setOutcome({ kind: "failure", reason: built.reason, detail: built.detail });
      return;
    }

    setOutcome(null);
    receive.mutate({
      orderId: selectedOrder.id,
      marker: selectedMarker,
      lines: built.lines,
    });
  }

  if (loading) return <div className="muted text-sm">{t("common.states.loading")}</div>;
  if (error) return <div className="text-sm">{t("common.states.error")}</div>;

  return (
    <section className="card space-y-4 p-4">
      <h2 className="section-title">{t("inventory.sections.purchaseOrders")}</h2>

      {orders.length === 0 ? (
        <div className="muted text-sm">{t("common.states.empty")}</div>
      ) : (
        <>
          <label className="block text-sm">
            <span className="muted text-xs">{t("inventory.receiving.selectOrder")}</span>
            <select
              className="control-input mt-1 w-full"
              value={selectedOrderId}
              onChange={(event) => {
                setSelectedOrderId(event.target.value);
                setOutcome(null);
              }}
            >
              <option value="">{t("common.actions.select")}</option>
              {orders.map((order) => (
                <option key={order.id} value={order.id}>
                  {t("inventory.receiving.orderOption", {
                    supplier:
                      order.supplier?.name ??
                      t("inventory.supplierPerformance.unknownSupplier"),
                    id: order.id,
                  })}
                </option>
              ))}
            </select>
          </label>

          {selectedOrder && (
            <div className="space-y-3">
              {alreadyReceived && (
                <div className="status-badge border-amber-500 text-amber-700">
                  {t("inventory.receiving.messages.alreadyReceived")}
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="table">
                  <thead className="muted text-xs">
                    <tr>
                      <th>{t("common.labels.name")}</th>
                      <th>{t("inventory.receiving.ordered")}</th>
                      <th>{t("inventory.receiving.received")}</th>
                      <th>{t("inventory.receiving.remaining")}</th>
                      <th>{t("inventory.receiving.receiveQuantity")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedOrder.items ?? []).map((item) => {
                      const remaining = defaultReceiveQuantity(item);
                      const draft = drafts[item.id];
                      return (
                        <tr key={item.id}>
                          <td className="py-2">
                            {item.ingredient?.name ?? item.ingredientId}
                          </td>
                          <td>{toDecimalNumber(item.quantity)}</td>
                          <td>{toDecimalNumber(item.receivedQty)}</td>
                          <td>{remaining}</td>
                          <td>
                            <input
                              type="number"
                              min={0}
                              max={remaining}
                              step="any"
                              className="table-input w-24"
                              value={draft ?? String(remaining)}
                              onChange={(event) =>
                                setDrafts((current) => ({
                                  ...current,
                                  [item.id]: event.target.value,
                                }))
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={handleReceive}
                disabled={!branchId || alreadyReceived || receive.isPending}
                className="btn-primary"
              >
                {receive.isPending
                  ? t("common.states.saving")
                  : t("inventory.receiving.receive")}
              </button>
            </div>
          )}

          {outcome && (
            <div
              role={outcome.kind === "failure" ? "alert" : "status"}
              aria-live={outcome.kind === "failure" ? "assertive" : "polite"}
              className={`rounded-lg border px-3 py-2 text-sm ${OUTCOME_CLASS[outcome.kind]}`}
            >
              {outcomeMessage(outcome)}
            </div>
          )}
        </>
      )}
    </section>
  );
}
