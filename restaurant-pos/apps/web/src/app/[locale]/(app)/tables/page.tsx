"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import FloorEditor from "@/components/tables/FloorEditor";
import MergeTransferPanel from "@/components/tables/MergeTransferPanel";
import SplitBillingPanel from "@/components/tables/SplitBillingPanel";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/PageStates";
import {
  createSplits,
  fetchFloors,
  fetchMergeGroups,
  fetchOrdersByTables,
  fetchSplits,
  linkOrder,
  mergeTables,
  moveTableToFloor,
  settleSplit,
  transferOrder,
  unlinkOrder,
  unmergeTables,
  updateTablePosition,
  updateTableStatus,
} from "@/lib/tables/api";
import type { GridPoint } from "@/lib/tables/layout";
import type { CreateSplitsPayload, SettleSplitPayload, TableStatus } from "@/lib/tables/types";
import { useAuthStore } from "@/store/authStore";

export default function TablesPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const branchId = useAuthStore((state) => state.user?.branchId);
  const [floorId, setFloorId] = useState<string | undefined>();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [error, setError] = useState("");

  const floorsQuery = useQuery({
    queryKey: ["floors", branchId],
    queryFn: () => fetchFloors(branchId),
  });
  const floors = floorsQuery.data ?? [];
  const activeFloorId = floorId ?? floors[0]?.id;
  const floor = floors.find((candidate) => candidate.id === activeFloorId);
  const tables = useMemo(() => floor?.tables ?? [], [floor]);
  const tableIds = useMemo(() => tables.map((table) => table.id), [tables]);

  const groupsQuery = useQuery({
    queryKey: ["table-merge-groups", activeFloorId],
    queryFn: () => fetchMergeGroups(activeFloorId),
    enabled: !!activeFloorId,
  });
  const ordersQuery = useQuery({
    queryKey: ["table-orders", tableIds],
    queryFn: () => fetchOrdersByTables(tableIds),
    enabled: tableIds.length > 0,
  });
  const splitsQuery = useQuery({
    queryKey: ["order-splits", selectedOrderId],
    queryFn: () => fetchSplits(selectedOrderId),
    enabled: !!selectedOrderId,
  });

  const groups = groupsQuery.data ?? [];
  const orders = ordersQuery.data ?? [];
  const selectedTables = useMemo(
    () => tables.filter((table) => selectedIds.includes(table.id)),
    [selectedIds, tables]
  );

  const invalidateAll = () => {
    setError("");
    void queryClient.invalidateQueries();
  };
  const onMutationError = () => setError(t("common.states.error"));

  const moveMutation = useMutation({
    mutationFn: ({ id, point }: { id: string; point: GridPoint }) => updateTablePosition(id, point),
    onSuccess: invalidateAll,
    onError: onMutationError,
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TableStatus }) => updateTableStatus(id, status),
    onSuccess: invalidateAll,
    onError: onMutationError,
  });
  const floorMutation = useMutation({
    mutationFn: ({ id, targetFloorId }: { id: string; targetFloorId: string }) => moveTableToFloor(id, targetFloorId),
    onSuccess: invalidateAll,
    onError: onMutationError,
  });
  const mergeMutation = useMutation({
    mutationFn: ({ tableIds: ids, primaryTableId }: { tableIds: string[]; primaryTableId: string }) =>
      mergeTables({ tableIds: ids, primaryTableId }),
    onSuccess: () => {
      setSelectedIds([]);
      invalidateAll();
    },
    onError: onMutationError,
  });
  const unmergeMutation = useMutation({
    mutationFn: (groupId: string) => unmergeTables(groupId),
    onSuccess: invalidateAll,
    onError: onMutationError,
  });
  const transferMutation = useMutation({
    mutationFn: ({ orderId, toTableId }: { orderId: string; toTableId: string }) => transferOrder(orderId, toTableId),
    onSuccess: invalidateAll,
    onError: onMutationError,
  });
  const linkMutation = useMutation({
    mutationFn: ({ orderId, tableId }: { orderId: string; tableId: string }) => linkOrder(orderId, tableId),
    onSuccess: invalidateAll,
    onError: onMutationError,
  });
  const unlinkMutation = useMutation({
    mutationFn: (orderId: string) => unlinkOrder(orderId),
    onSuccess: invalidateAll,
    onError: onMutationError,
  });
  const createSplitsMutation = useMutation({
    mutationFn: ({ orderId, payload }: { orderId: string; payload: CreateSplitsPayload }) =>
      createSplits(orderId, payload),
    onSuccess: invalidateAll,
    onError: onMutationError,
  });
  const settleSplitMutation = useMutation({
    mutationFn: ({ orderId, splitId, payload }: { orderId: string; splitId: string; payload: SettleSplitPayload }) =>
      settleSplit(orderId, splitId, payload),
    onSuccess: invalidateAll,
    onError: onMutationError,
  });

  const busy = [
    moveMutation,
    statusMutation,
    floorMutation,
    mergeMutation,
    unmergeMutation,
    transferMutation,
    linkMutation,
    unlinkMutation,
    createSplitsMutation,
    settleSplitMutation,
  ].some((mutation) => mutation.isPending);

  const handleToggleSelect = (tableId: string, additive: boolean) => {
    setSelectedIds((previous) => {
      if (additive) {
        return previous.includes(tableId)
          ? previous.filter((id) => id !== tableId)
          : [...previous, tableId];
      }
      return previous.length === 1 && previous[0] === tableId ? [] : [tableId];
    });
  };

  if (floorsQuery.isLoading) {
    return <LoadingState label={t("common.states.loading")} className="mx-auto max-w-3xl" />;
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <div className="flex flex-col gap-4 border-b border-line pb-5">
        <h1 className="page-title">{t("tables.title")}</h1>
        <div className="card flex flex-wrap items-center gap-2 p-3" role="group" aria-label={t("tables.editor.floor")}>
          {floors.map((candidate) => (
            <button
              type="button"
              key={candidate.id}
              onClick={() => {
                setFloorId(candidate.id);
                setSelectedIds([]);
              }}
              className={activeFloorId === candidate.id ? "chip chip-active" : "chip transition motion-reduce:transition-none hover:border-primary/40 hover:text-primary"}
              aria-pressed={activeFloorId === candidate.id}
            >
              {candidate.name}
            </button>
          ))}
          {!floors.length ? <span className="text-xs text-muted">{t("common.states.empty")}</span> : null}
        </div>
      </div>

      {floorsQuery.isError ? <ErrorState label={t("common.states.error")} /> : null}
      {error ? <ErrorState label={error} /> : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <FloorEditor
          floor={floor}
          groups={groups}
          orders={orders}
          selectedIds={selectedIds}
          busy={busy}
          onToggleSelect={handleToggleSelect}
          onMove={(id, point) => moveMutation.mutate({ id, point })}
          onStatusChange={(id, status) => statusMutation.mutate({ id, status })}
        />

        <div className="space-y-4">
          <MergeTransferPanel
            tables={tables}
            floors={floors}
            groups={groups}
            orders={orders}
            selectedTables={selectedTables}
            busy={busy}
            onMerge={(ids, primaryTableId) => mergeMutation.mutate({ tableIds: ids, primaryTableId })}
            onUnmerge={(groupId) => unmergeMutation.mutate(groupId)}
            onTransfer={(orderId, toTableId) => transferMutation.mutate({ orderId, toTableId })}
            onLink={(orderId, tableId) => linkMutation.mutate({ orderId, tableId })}
            onUnlink={(orderId) => unlinkMutation.mutate(orderId)}
            onMoveTable={(id, targetFloorId) => floorMutation.mutate({ id, targetFloorId })}
          />

          <SplitBillingPanel
            orders={orders}
            selectedOrderId={selectedOrderId}
            plan={splitsQuery.data ?? null}
            busy={busy}
            onSelectOrder={setSelectedOrderId}
            onCreate={(orderId, payload) => createSplitsMutation.mutate({ orderId, payload })}
            onSettle={(orderId, splitId, payload) => settleSplitMutation.mutate({ orderId, splitId, payload })}
          />
        </div>
      </div>

      {!floor && !floorsQuery.isLoading ? (
        <EmptyState label={t("common.states.empty")} />
      ) : null}
    </div>
  );
}
