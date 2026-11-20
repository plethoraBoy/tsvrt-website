"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { deleteBranchPrice, fetchBranches, fetchBranchPrices, saveBranchPrice } from "@/lib/menu/api";
import type { ApiBranchPrice } from "@/lib/menu/types";
import { toNumber } from "@/lib/menu/types";

export function BranchPriceEditor({ itemId }: { itemId: string }) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [edits, setEdits] = useState<Record<string, Partial<ApiBranchPrice>>>({});

  const { data } = useQuery({ queryKey: ["branchPrices", itemId], queryFn: () => fetchBranchPrices(itemId) });
  const { data: branches } = useQuery({ queryKey: ["branches"], queryFn: fetchBranches });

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

  return (
    <section className="card space-y-3 p-4">
      <h2 className="font-semibold">{t("menu.sections.branchPrices")}</h2>
      <p className="muted text-xs">{t("menu.branchPrices.hint")}</p>

      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.id} className="grid grid-cols-1 gap-2 rounded-lg border border-[var(--border)] p-2 md:grid-cols-4">
            <div className="flex items-center text-sm">{row.branch?.name ?? row.branchId}</div>
            <input
              className="control-input text-sm"
              type="number"
              min={0}
              step="0.01"
              value={toNumber(row.price)}
              onChange={(event) => patch(row.id, { price: Number(event.target.value) })}
              aria-label={t("common.labels.price")}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={row.active}
                onChange={(event) => patch(row.id, { active: event.target.checked })}
              />
              {t("menu.fields.enabled")}
            </label>
            <div className="flex gap-1">
              <button type="button" className="btn-secondary text-sm" onClick={() => save.mutate(row)}>
                {t("common.actions.save")}
              </button>
              <button
                type="button"
                onClick={() => remove.mutate(row.branchId)}
                aria-label={t("common.actions.delete")}
              >
                <Trash2 size={14} className="text-danger" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <AddBranchPrice itemId={itemId} branches={(branches ?? []).filter((branch) => !rows.some((row) => row.branchId === branch.id))} />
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
    <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
      <select
        className="control-input text-sm"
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
      <input
        className="control-input text-sm"
        type="number"
        min={0}
        step="0.01"
        value={price}
        onChange={(event) => setPrice(Number(event.target.value))}
        aria-label={t("common.labels.price")}
      />
      <button
        type="button"
        className="btn-primary text-sm"
        disabled={!branchId}
        onClick={() => create.mutate()}
      >
        {t("common.actions.add")}
      </button>
    </div>
  );
}
