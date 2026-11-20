"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { groupForTable } from "@/lib/tables/merge";
import type { DiningTable, Floor, MergeGroup, OrderSummary } from "@/lib/tables/types";
import {
  linkOrderSchema,
  mergeSelectionSchema,
  transferOrderSchema,
} from "@/lib/tables/validation";

export interface MergeTransferPanelProps {
  tables: readonly DiningTable[];
  floors: readonly Floor[];
  groups: readonly MergeGroup[];
  orders: readonly OrderSummary[];
  selectedTables: readonly DiningTable[];
  busy: boolean;
  onMerge: (tableIds: string[], primaryTableId: string) => void;
  onUnmerge: (groupId: string) => void;
  onTransfer: (orderId: string, toTableId: string) => void;
  onLink: (orderId: string, tableId: string) => void;
  onUnlink: (orderId: string) => void;
  onMoveTable: (tableId: string, floorId: string) => void;
}

export function MergeTransferPanel({
  tables,
  floors,
  groups,
  orders,
  selectedTables,
  busy,
  onMerge,
  onUnmerge,
  onTransfer,
  onLink,
  onUnlink,
  onMoveTable,
}: MergeTransferPanelProps) {
  const t = useTranslations();
  const [primaryOverride, setPrimaryOverride] = useState("");
  const [floorOverride, setFloorOverride] = useState("");
  const [orderId, setOrderId] = useState("");
  const [destinationTableId, setDestinationTableId] = useState("");
  const [error, setError] = useState("");

  const selectedIds = useMemo(() => selectedTables.map((table) => table.id), [selectedTables]);
  const primaryTableId = selectedTables.some((table) => table.id === primaryOverride)
    ? primaryOverride
    : selectedTables[0]?.id ?? "";
  const defaultFloorId = selectedTables[0]?.floorId ?? floors[0]?.id ?? "";
  const targetFloorId = floors.some((floor) => floor.id === floorOverride)
    ? floorOverride
    : defaultFloorId;

  const selectedGroup = useMemo(() => {
    const first = selectedTables[0];
    if (!first) return undefined;
    const group = groupForTable(groups, first.id);
    if (!group) return undefined;
    return selectedIds.every((id) => group.tableIds.includes(id)) ? group : undefined;
  }, [groups, selectedIds, selectedTables]);

  const selectedOrder = orders.find((order) => order.id === orderId);
  const unlinkTarget = selectedOrder?.tableId
    ? tables.find((table) => table.id === selectedOrder.tableId)
    : undefined;
  const transferTargets = tables.filter((table) => table.id !== selectedOrder?.tableId);
  const primaryNumber = tables.find((table) => table.id === selectedGroup?.primaryTableId)?.number ?? "";

  const fail = (message: string) => {
    setError(message);
  };

  const handleMerge = () => {
    setError("");
    const parsed = mergeSelectionSchema.safeParse({ tableIds: selectedIds, primaryTableId });
    if (!parsed.success) {
      fail(t("tables.validation.selectTwo"));
      return;
    }
    onMerge(parsed.data.tableIds, parsed.data.primaryTableId);
  };

  const handleTransfer = () => {
    setError("");
    const parsed = transferOrderSchema.safeParse({ orderId, toTableId: destinationTableId });
    if (!parsed.success) {
      fail(t("tables.validation.transferRequired"));
      return;
    }
    onTransfer(parsed.data.orderId, parsed.data.toTableId);
  };

  const handleLink = () => {
    setError("");
    const parsed = linkOrderSchema.safeParse({ orderId, tableId: selectedTables[0]?.id ?? "" });
    if (!parsed.success) {
      fail(t("tables.validation.selectionRequired"));
      return;
    }
    onLink(parsed.data.orderId, parsed.data.tableId);
  };

  const handleUnlink = () => {
    setError("");
    if (!transferOrderSchema.safeParse({ orderId, toTableId: selectedOrder?.tableId ?? "" }).success) {
      fail(t("tables.validation.selectionRequired"));
      return;
    }
    onUnlink(orderId);
  };

  const handleMoveTable = () => {
    setError("");
    const tableId = selectedTables[0]?.id ?? "";
    if (!tableId || !targetFloorId) {
      fail(t("tables.validation.selectionRequired"));
      return;
    }
    onMoveTable(tableId, targetFloorId);
  };

  return (
    <div className="card space-y-4 p-4">
      <div className="space-y-2">
        <h2 className="text-sm font-semibold">{t("tables.actions.merge")}</h2>
        <p className="muted text-sm">{t("tables.selection.count", { count: selectedTables.length })}</p>
        {selectedTables.length >= 2 ? (
          <div className="flex flex-wrap items-end gap-2">
            <label className="space-y-1 text-xs font-medium text-muted">
              <span className="block">{t("tables.merge.primary")}</span>
              <select
                className="control-input"
                value={primaryTableId}
                onChange={(event) => setPrimaryOverride(event.target.value)}
              >
                {selectedTables.map((table) => (
                  <option key={table.id} value={table.id}>
                    {t("tables.table", { number: table.number })}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn-primary" disabled={busy} onClick={handleMerge}>
              {t("tables.actions.merge")}
            </button>
          </div>
        ) : null}
        {selectedGroup ? (
          <button type="button" className="btn-secondary" disabled={busy} onClick={() => onUnmerge(selectedGroup.id)}>
            {t("tables.merge.unmerge", { number: primaryNumber })}
          </button>
        ) : null}
      </div>

      <div className="space-y-2 border-t border-line pt-3">
        <h2 className="text-sm font-semibold">{t("tables.actions.transfer")}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-muted">
            <span className="block">{t("common.labels.orderNumber")}</span>
            <select className="control-input w-full" value={orderId} onChange={(event) => {
              setOrderId(event.target.value);
              setDestinationTableId("");
            }}>
              <option value="">{t("common.actions.select")}</option>
              {orders.map((order) => (
                <option key={order.id} value={order.id}>
                  {order.orderNumber}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-muted">
            <span className="block">{t("common.labels.to")}</span>
            <select
              className="control-input w-full"
              value={destinationTableId}
              onChange={(event) => setDestinationTableId(event.target.value)}
            >
              <option value="">{t("common.actions.select")}</option>
              {transferTargets.map((table) => (
                <option key={table.id} value={table.id}>
                  {t("tables.table", { number: table.number })}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" disabled={busy} onClick={handleTransfer}>
            {t("tables.actions.transfer")}
          </button>
          <button type="button" className="btn-secondary" disabled={busy || !selectedTables[0]} onClick={handleLink}>
            {t("tables.transfer.link")}
          </button>
          <button type="button" className="btn-secondary" disabled={busy || !unlinkTarget} onClick={handleUnlink}>
            {t("tables.transfer.unlink", { number: unlinkTarget?.number ?? "" })}
          </button>
        </div>
      </div>

      {selectedTables[0] ? (
        <div className="space-y-2 border-t border-line pt-3">
          <h2 className="text-sm font-semibold">{t("tables.transfer.moveToFloor")}</h2>
          <div className="flex flex-wrap items-end gap-2">
            <label className="space-y-1 text-xs font-medium text-muted">
              <span className="block">{t("tables.editor.floor")}</span>
              <select
                className="control-input"
                value={targetFloorId}
                onChange={(event) => setFloorOverride(event.target.value)}
              >
                {floors.map((floor) => (
                  <option key={floor.id} value={floor.id}>
                    {floor.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn-secondary" disabled={busy} onClick={handleMoveTable}>
              {t("common.actions.save")}
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default MergeTransferPanel;
