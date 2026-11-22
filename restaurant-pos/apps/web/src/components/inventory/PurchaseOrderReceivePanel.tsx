"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Alert, Badge, Button, type DataTableColumn } from "@restaurant-pos/ui";
import { LocalizedDataTable as DataTable } from "@/components/common/LocalizedDataTable";
import api from "@/lib/api";
import { useApiErrorMessage } from "@/hooks/useApiErrorMessage";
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
import { EmptyState, ErrorState, LoadingState } from "@/components/common/PageStates";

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

const OUTCOME_TONE = {
  success: "success",
  skipped: "warning",
  failure: "danger",
} as const;

export default function PurchaseOrderReceivePanel({
  orders,
  branchId,
  loading = false,
  error = false,
}: PurchaseOrderReceivePanelProps) {
  const t = useTranslations();
  const apiError = useApiErrorMessage();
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
        detail: apiError(receiveError),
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

  if (loading) return <LoadingState label={t("common.states.loading")} />;
  if (error) return <ErrorState label={t("common.states.error")} />;

  return (
    <section className="panel">
      <div className="panel-header">
        <h2 className="section-title">{t("inventory.sections.purchaseOrders")}</h2>
      </div>
      <div className="panel-body space-y-4">
        {orders.length === 0 ? (
          <EmptyState label={t("common.states.empty")} />
        ) : (
          <>
            <label className="block">
              <span className="field-label">{t("inventory.receiving.selectOrder")}</span>
              <select
                className="control-input w-full min-w-0 w-full min-w-0"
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
                  <Badge tone="warning">
                    {t("inventory.receiving.messages.alreadyReceived")}
                  </Badge>
                )}

                <DataTable<NonNullable<PurchaseOrderRecord["items"]>[number]>
                  data={selectedOrder.items ?? []}
                  columns={
                    [
                      {
                        id: "name",
                        header: t("common.labels.name"),
                        cell: (item) => (
                          <span className="font-medium">
                            {item.ingredient?.name ?? item.ingredientId}
                          </span>
                        ),
                        value: (item) => item.ingredient?.name ?? item.ingredientId,
                        sortable: true,
                      },
                      {
                        id: "ordered",
                        header: t("inventory.receiving.ordered"),
                        cell: (item) => (
                          <span className="tabular-nums">{toDecimalNumber(item.quantity)}</span>
                        ),
                        value: (item) => toDecimalNumber(item.quantity),
                        sortable: true,
                        align: "right",
                      },
                      {
                        id: "received",
                        header: t("inventory.receiving.received"),
                        cell: (item) => (
                          <span className="tabular-nums">{toDecimalNumber(item.receivedQty)}</span>
                        ),
                        value: (item) => toDecimalNumber(item.receivedQty),
                        sortable: true,
                        align: "right",
                      },
                      {
                        id: "remaining",
                        header: t("inventory.receiving.remaining"),
                        cell: (item) => (
                          <span className="tabular-nums">{defaultReceiveQuantity(item)}</span>
                        ),
                        value: (item) => defaultReceiveQuantity(item),
                        sortable: true,
                        align: "right",
                      },
                      {
                        id: "receiveQuantity",
                        header: t("inventory.receiving.receiveQuantity"),
                        cell: (item) => {
                          const remaining = defaultReceiveQuantity(item);
                          return (
                            <input
                              type="number"
                              min={0}
                              max={remaining}
                              step="any"
                              className="table-input w-24 tabular-nums"
                              value={drafts[item.id] ?? String(remaining)}
                              onChange={(event) =>
                                setDrafts((current) => ({
                                  ...current,
                                  [item.id]: event.target.value,
                                }))
                              }
                              aria-label={`${t("inventory.receiving.receiveQuantity")} ${
                                item.ingredient?.name ?? item.ingredientId
                              }`}
                            />
                          );
                        },
                        align: "right",
                      },
                    ] satisfies DataTableColumn<NonNullable<PurchaseOrderRecord["items"]>[number]>[]
                  }
                  getRowId={(item) => item.id}
                  ariaLabel={t("inventory.sections.purchaseOrders")}
                  emptyLabel={t("common.states.empty")}
                  labels={{
                    search: t("common.actions.search"),
                    searchPlaceholder: t("pos.searchPlaceholder"),
                    all: t("pos.all"),
                    rowsPerPage: t("reports.fields.pageSize"),
                    showing: (from, to, total) => `${from}–${to} ${t("reports.labels.of")} ${total}`,
                    previousPage: t("common.actions.back"),
                    nextPage: t("common.actions.next"),
                  }}
                />

                <div className="toolbar border-t border-line pt-4">
                  <Button
                    type="button"
                    onClick={handleReceive}
                    disabled={!branchId || alreadyReceived || receive.isPending}
                  >
                    {receive.isPending
                      ? t("common.states.saving")
                      : t("inventory.receiving.receive")}
                  </Button>
                </div>
              </div>
            )}

            {outcome && (
              <Alert
                role={outcome.kind === "failure" ? "alert" : "status"}
                aria-live={outcome.kind === "failure" ? "assertive" : "polite"}
                tone={OUTCOME_TONE[outcome.kind]}
                title={outcomeMessage(outcome)}
                className="px-3 py-2"
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
