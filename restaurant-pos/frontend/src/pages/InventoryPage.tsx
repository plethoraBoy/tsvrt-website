import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { DataState, PageHeader } from "../components/ui/PageStates";

const controlClass =
  "w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10";

export default function InventoryPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const branchId = useAuthStore((s) => s.user?.branchId);
  const [tab, setTab] = useState<"ingredients" | "inventory" | "suppliers">("ingredients");
  const [ingForm, setIngForm] = useState<any>({ name: "", unit: "kg", minStock: 0, costPerUnit: 0 });
  const [showIng, setShowIng] = useState(false);

  const ingredientsQuery = useQuery({ queryKey: ["ingredients"], queryFn: async () => (await api.get("/ingredients")).data });
  const inventoryQuery = useQuery({ queryKey: ["inventory", branchId], queryFn: async () => (await api.get("/ingredients/inventory", { params: { branchId } })).data });
  const suppliersQuery = useQuery({ queryKey: ["suppliers"], queryFn: async () => (await api.get("/ingredients/suppliers")).data });

  const activeQuery = tab === "ingredients" ? ingredientsQuery : tab === "inventory" ? inventoryQuery : suppliersQuery;
  const ingredients = ingredientsQuery.data;
  const inventory = inventoryQuery.data;
  const suppliers = suppliersQuery.data;

  const saveIng = useMutation({
    mutationFn: async () => (await api.post("/ingredients", ingForm)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ingredients"] }); setShowIng(false); },
  });
  const adjust = useMutation({
    mutationFn: async ({ ingredientId, quantity }: any) => (await api.post("/ingredients/inventory/adjust", { branchId, ingredientId, quantity, type: "ADJUSTMENT" })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["inventory"] }),
  });

  return (
    <div className="space-y-5">
      <PageHeader title={t("nav.inventory")} description={t("inventory.description", { defaultValue: "Ingredients, stock levels and suppliers" })} />

      <div className="flex flex-wrap gap-2">
        {(["ingredients", "inventory", "suppliers"] as const).map((tb) => (
          <button
            key={tb}
            type="button"
            onClick={() => setTab(tb)}
            aria-pressed={tab === tb}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize transition ${
              tab === tb
                ? "border-primary bg-primary text-primary-contrast shadow-card"
                : "border-line bg-surface text-muted hover:border-primary hover:text-primary"
            }`}
          >
            {tb}
          </button>
        ))}
      </div>

      {(activeQuery.isPending || activeQuery.isError) && (
        <DataState
          loading={activeQuery.isPending}
          error={activeQuery.isError}
          loadingLabel={t("common.states.loading", { defaultValue: "Loading…" })}
          errorLabel={t("inventory.loadError", { defaultValue: "Could not load inventory" })}
          retryLabel={t("common.actions.confirm", { defaultValue: "Try again" })}
          onRetry={() => void activeQuery.refetch()}
        />
      )}

      {!activeQuery.isPending && !activeQuery.isError && (
        <>
          {tab === "ingredients" && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowIng(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:-translate-y-px hover:shadow-lift"
              >
                <Plus size={16} aria-hidden="true" /> Add Ingredient
              </button>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {(ingredients || []).map((ing: any) => (
                  <article key={ing.id} className="rounded-card border border-line bg-card p-5 shadow-card">
                    <div className="font-semibold text-foreground">{ing.name}</div>
                    <div className="mt-1 text-xs text-muted tabular-nums">
                      {ing.unit} · min: {ing.minStock} · cost: ₹{ing.costPerUnit}
                    </div>
                  </article>
                ))}
              </div>
              {!ingredients?.length && <DataState empty emptyLabel={t("common.states.noResults", { defaultValue: "Nothing found" })} />}
            </div>
          )}

          {tab === "inventory" && (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {(inventory || []).map((inv: any) => (
                <article key={inv.id} className="rounded-card border border-line bg-card p-5 shadow-card">
                  <div className="font-semibold text-foreground">{inv.ingredient?.name}</div>
                  <div className="mt-1 text-sm text-muted tabular-nums">
                    Stock: <span className="font-semibold text-foreground">{inv.quantity} {inv.ingredient?.unit}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="number"
                      className={`${controlClass} w-20 tabular-nums`}
                      placeholder="+/-"
                      aria-label="Adjust quantity"
                      onKeyDown={(e) => { if (e.key === "Enter") adjust.mutate({ ingredientId: inv.ingredientId, quantity: Number((e.target as any).value) }); }}
                    />
                    <span className="text-xs text-muted">Enter to adjust</span>
                  </div>
                </article>
              ))}
              {!inventory?.length && (
                <div className="md:col-span-2 xl:col-span-3">
                  <DataState empty emptyLabel={t("common.states.noResults", { defaultValue: "Nothing found" })} />
                </div>
              )}
            </div>
          )}

          {tab === "suppliers" && (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {(suppliers || []).map((s: any) => (
                <article key={s.id} className="rounded-card border border-line bg-card p-5 shadow-card">
                  <div className="font-semibold text-foreground">{s.name}</div>
                  <div className="mt-1 text-xs text-muted">{s.contact} · {s.phone} · {s.email}</div>
                </article>
              ))}
              {!suppliers?.length && (
                <div className="md:col-span-2 xl:col-span-3">
                  <DataState empty emptyLabel={t("common.states.noResults", { defaultValue: "Nothing found" })} />
                </div>
              )}
            </div>
          )}
        </>
      )}

      {showIng && (
        <div className="modal-backdrop" onClick={() => setShowIng(false)}>
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md space-y-3 rounded-card border border-line bg-card p-5 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-foreground">Add Ingredient</h2>
            <input className={controlClass} placeholder="Name" value={ingForm.name} onChange={(e) => setIngForm({ ...ingForm, name: e.target.value })} aria-label="Name" />
            <input className={controlClass} placeholder="Unit" value={ingForm.unit} onChange={(e) => setIngForm({ ...ingForm, unit: e.target.value })} aria-label="Unit" />
            <input className={`${controlClass} tabular-nums`} type="number" placeholder="Min Stock" value={ingForm.minStock} onChange={(e) => setIngForm({ ...ingForm, minStock: Number(e.target.value) })} aria-label="Min Stock" />
            <input className={`${controlClass} tabular-nums`} type="number" placeholder="Cost/Unit" value={ingForm.costPerUnit} onChange={(e) => setIngForm({ ...ingForm, costPerUnit: Number(e.target.value) })} aria-label="Cost per unit" />
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setShowIng(false)} className="flex-1 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary">
                {t("common.cancel")}
              </button>
              <button type="button" onClick={() => saveIng.mutate()} disabled={saveIng.isPending} className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:-translate-y-px hover:shadow-lift disabled:pointer-events-none disabled:opacity-50">
                {t("common.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
