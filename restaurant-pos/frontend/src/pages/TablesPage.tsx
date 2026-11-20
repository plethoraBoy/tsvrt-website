import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useTranslation } from "react-i18next";
import { DataState, PageHeader } from "../components/ui/PageStates";

export default function TablesPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const branchId = useAuthStore((s) => s.user?.branchId);
  const [floorId, setFloorId] = useState<string | undefined>();

  const { data: floors, isPending, isError, refetch } = useQuery({ queryKey: ["floors", branchId], queryFn: async () => (await api.get("/floors", { params: { branchId } })).data });

  const selectedFloor = floorId || floors?.[0]?.id;
  const floor = floors?.find((f: any) => f.id === selectedFloor);

  const updateTable = useMutation({
    mutationFn: async ({ id, status }: any) => (await api.put(`/floors/tables/${id}`, { status })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["floors"] }),
  });

  const statusColor: Record<string, string> = {
    AVAILABLE: "border-success/30 bg-success/10 text-success",
    OCCUPIED: "border-danger/30 bg-danger/10 text-danger",
    RESERVED: "border-warning/30 bg-warning/10 text-warning",
    CLEANING: "border-info/30 bg-info/10 text-info",
  };

  return (
    <div className="space-y-5">
      <PageHeader title={t("nav.tables")} description={t("pos.selectTable", { defaultValue: "Manage floor plans and table status" })} />

      <div className="flex flex-wrap gap-2">
        {(floors || []).map((f: any) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFloorId(f.id)}
            aria-pressed={selectedFloor === f.id}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              selectedFloor === f.id
                ? "border-primary bg-primary text-primary-contrast shadow-card"
                : "border-line bg-surface text-muted hover:border-primary hover:text-primary"
            }`}
          >
            {f.name}
          </button>
        ))}
      </div>

      {(isPending || isError) && (
        <DataState
          loading={isPending}
          error={isError}
          loadingLabel={t("common.states.loading", { defaultValue: "Loading…" })}
          errorLabel={t("tables.loadError", { defaultValue: "Could not load tables" })}
          retryLabel={t("common.actions.confirm", { defaultValue: "Try again" })}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !isError && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {(floor?.tables || []).map((tb: any) => (
            <article key={tb.id} className={`rounded-card border bg-card p-4 shadow-card ${statusColor[tb.status] || "border-line"}`}>
              <div className="font-semibold text-foreground">Table {tb.number}</div>
              <div className="mt-1 text-xs text-muted">Cap: {tb.capacity}</div>
              <div className="mt-2">
                <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${statusColor[tb.status] || "border-line bg-surface text-muted"}`}>
                  {tb.status}
                </span>
              </div>
              <select
                className="mt-3 w-full rounded-xl border border-line bg-surface px-2 py-1.5 text-xs text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                value={tb.status}
                onChange={(e) => updateTable.mutate({ id: tb.id, status: e.target.value })}
                aria-label={t("common.status", { defaultValue: "Status" })}
              >
                {["AVAILABLE", "OCCUPIED", "RESERVED", "CLEANING"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </article>
          ))}
          {!floor?.tables?.length && (
            <div className="col-span-full">
              <DataState empty emptyLabel={t("common.states.noResults", { defaultValue: "Nothing found" })} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
