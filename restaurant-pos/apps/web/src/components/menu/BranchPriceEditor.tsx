"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/common/PageStates";
import { deleteBranchPrice, fetchBranches, fetchBranchPrices, saveBranchPrice } from "@/lib/menu/api";
import type { ApiBranchPrice } from "@/lib/menu/types";
import { toNumber } from "@/lib/menu/types";

export function BranchPriceEditor({ itemId }: { itemId: string }) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [edits, setEdits] = useState<Record<string, Partial<ApiBranchPrice>>>({});

  const { data, isLoading: pricesLoading, isError: pricesError } = useQuery({
    queryKey: ["branchPrices", itemId],
    queryFn: () => fetchBranchPrices(itemId),
  });
  const { data: branches, isLoading: branchesLoading, isError: branchesError } = useQuery({
    queryKey: ["branches"],
    queryFn: fetchBranches,
  });

  const rows = (data ?? []).map((row) => ({ ...row, ...(edits[row.id] ?? {}) }));

  const invalidate = () => {
    setEdits({});
    queryClient.invalidateQueries({ queryKey: ["branchPrices", itemId] });
  };
  const save = useMutation({
    mutationFn: (row: ApiBranchPrice) => saveBranchPrice(itemId, row.branchId, toNumber(row.price), row.active),
    onSuccess: invalidate,
  });
  const remove = useMutation({ mutationFn: (branchId: string) => deleteBranchPrice(itemId, branchId), onSuccess: invalidate });

  const patch = (id: string, next: Partial<ApiBranchPrice>) => {
    setEdits((current) => ({ ...current, [id]: { ...(current[id] ?? {}), ...next } }));
  };

  if (pricesError || branchesError) return <ErrorState label={t("common.states.error")} />;
  if (pricesLoading || branchesLoading) return <LoadingState label={t("common.states.loading")} />;

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2 className="section-title">{t("menu.sections.branchPrices")}</h2>
          <p className="field-help">{t("menu.branchPrices.hint")}</p>
        </div>
      </div>
      <div className="panel-body space-y-4">
        {rows.length === 0 ? (
          <p className="field-help">{t("common.states.empty")}</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("common.labels.branch")}</th>
                  <th>{t("common.labels.price")}</th>
                  <th>{t("menu.fields.enabled")}</th>
                  <th className="text-right">{t("common.actions.edit")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="font-medium">{row.branch?.name ?? row.branchId}</td>
                    <td>
                      <input
                        className="table-input w-32 tabular-nums"
                        type="number"
                        min={0}
                        step="0.01"
                        value={toNumber(row.price)}
                        onChange={(event) => patch(row.id, { price: Number(event.target.value) })}
                        aria-label={t("common.labels.price")}
                      />
                    </td>
                    <td>
                      <label className="inline-flex items-center gap-2 text-sm text-foreground">
                        <input
                          type="checkbox"
                          checked={row.active}
                          onChange={(event) => patch(row.id, { active: event.target.checked })}
                        />
                        {t("menu.fields.enabled")}
                      </label>
                    </td>
                    <td>
                      <div className="toolbar justify-end">
                        <button type="button" className="btn-secondary h-9 px-3 text-xs" onClick={() => save.mutate(row)}>
                          {t("common.actions.save")}
                        </button>
                        <button
                          type="button"
                          onClick={() => remove.mutate(row.branchId)}
                          aria-label={t("common.actions.delete")}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-line bg-surface text-danger transition-colors hover:border-danger"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AddBranchPrice itemId={itemId} branches={(branches ?? []).filter((branch) => !rows.some((row) => row.branchId === branch.id))} />
      </div>
    </section>
  );
}

function AddBranchPrice({
  itemId,
  branches,
}: {
  itemId: string;
  branches: Array<{ id: string; name: string }>;
}) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [branchId, setBranchId] = useState("");
  const [price, setPrice] = useState(0);
  const create = useMutation({
    mutationFn: () => saveBranchPrice(itemId, branchId, price, true),
    onSuccess: () => {
      setBranchId("");
      setPrice(0);
      queryClient.invalidateQueries({ queryKey: ["branchPrices", itemId] });
    },
  });

  return (
    <div className="grid gap-3 border-t border-line pt-4 md:grid-cols-3">
      <label className="block">
        <span className="field-label">{t("common.labels.branch")}</span>
        <select
          className="control-input"
          value={branchId}
          onChange={(event) => setBranchId(event.target.value)}
          aria-label={t("common.labels.branch")}
        >
          <option value="">{t("common.actions.selectBranch")}</option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="field-label">{t("common.labels.price")}</span>
        <input
          className="control-input tabular-nums"
          type="number"
          min={0}
          step="0.01"
          value={price}
          onChange={(event) => setPrice(Number(event.target.value))}
          aria-label={t("common.labels.price")}
        />
      </label>
      <div className="flex items-end">
        <button
          type="button"
          className="btn-primary w-full"
          disabled={!branchId}
          onClick={() => create.mutate()}
        >
          <Plus size={14} aria-hidden="true" /> {t("common.actions.add")}
        </button>
      </div>
    </div>
  );
}
