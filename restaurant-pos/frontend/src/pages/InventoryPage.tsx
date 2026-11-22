import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { resolveApiMessage } from "@restaurant-pos/shared";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle, Plus } from "lucide-react";
import { DataState, PageHeader } from "../components/ui/PageStates";
import { useLocaleStore } from "../store/localeStore";
import { useFormatters } from "../lib/format";

const controlClass = "control-input";

const tabKeys: Record<string, string> = {
  ingredients: "inventory.sections.ingredients",
  inventory: "inventory.sections.stock",
  suppliers: "inventory.sections.suppliers",
};

export default function InventoryPage() {
  const { t } = useTranslation();
  const locale = useLocaleStore((state) => state.locale);
  const { currency, number } = useFormatters();
  const qc = useQueryClient();
  const branchId = useAuthStore((s) => s.user?.branchId);
  const [tab, setTab] = useState<"ingredients" | "inventory" | "suppliers">("ingredients");
  const [ingForm, setIngForm] = useState<any>({ name: "", unit: "kg", minStock: 0, costPerUnit: 0 });
  const [showIng, setShowIng] = useState(false);
  const [banner, setBanner] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const ingredientsQuery = useQuery({ queryKey: ["ingredients"], queryFn: async () => (await api.get("/ingredients")).data });
  const inventoryQuery = useQuery({ queryKey: ["inventory", branchId], queryFn: async () => (await api.get("/ingredients/inventory", { params: { branchId } })).data });
  const suppliersQuery = useQuery({ queryKey: ["suppliers"], queryFn: async () => (await api.get("/ingredients/suppliers")).data });

  const activeQuery = tab === "ingredients" ? ingredientsQuery : tab === "inventory" ? inventoryQuery : suppliersQuery;
  const ingredients = ingredientsQuery.data;
  const inventory = inventoryQuery.data;
  const suppliers = suppliersQuery.data;

  const saveIng = useMutation({
    mutationFn: async () => (await api.post("/ingredients", ingForm)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ingredients"] });
      setShowIng(false);
      setBanner({ kind: "success", text: t("common.states.success") });
    },
    onError: (error) => setBanner({ kind: "error", text: resolveApiMessage(locale, error) }),
  });
  const adjust = useMutation({
    mutationFn: async ({ ingredientId, quantity }: any) => (await api.post("/ingredients/inventory/adjust", { branchId, ingredientId, quantity, type: "ADJUSTMENT" })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inventory"] });
      setBanner({ kind: "success", text: t("common.states.success") });
    },
    onError: (error) => setBanner({ kind: "error", text: resolveApiMessage(locale, error) }),
  });

  return (
    <div className="space-y-5">
      <PageHeader title={t("nav.inventory")} />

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

      <div className="flex flex-wrap gap-2">
        {(["ingredients", "inventory", "suppliers"] as const).map((tb) => (
          <button
            key={tb}
            type="button"
            onClick={() => setTab(tb)}
            aria-pressed={tab === tb}
            className="chip"
          >
            {t(tabKeys[tb])}
          </button>
        ))}
      </div>

      {(activeQuery.isPending || activeQuery.error) && (
        <DataState
          loading={activeQuery.isPending}
          error={activeQuery.error}
          onRetry={() => void activeQuery.refetch()}
        />
      )}

      {!activeQuery.isPending && !activeQuery.error && (
        <>
          {tab === "ingredients" && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowIng(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:shadow-lift"
              >
                <Plus size={16} aria-hidden="true" /> {t("inventory.actions.addIngredient")}
              </button>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {(ingredients || []).map((ing: any) => (
                  <article key={ing.id} className="rounded-card border border-line bg-card p-5 shadow-card">
                    <div className="font-semibold text-foreground">{ing.name}</div>
                    <div className="mt-1 text-xs text-muted tabular-nums">
                      {ing.unit} · {t("common.labels.minStock")}: {number(ing.minStock)} · {t("common.labels.costPerUnit")}: {currency(ing.costPerUnit)}
                    </div>
                  </article>
                ))}
              </div>
              {!ingredients?.length && <DataState empty />}
            </div>
          )}

          {tab === "inventory" && (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {(inventory || []).map((inv: any) => (
                <article key={inv.id} className="rounded-card border border-line bg-card p-5 shadow-card">
                  <div className="font-semibold text-foreground">{inv.ingredient?.name}</div>
                  <div className="mt-1 text-sm text-muted tabular-nums">
                    {t("inventory.fields.stock", {
                      quantity: number(Number(inv.quantity) || 0),
                      unit: inv.ingredient?.unit ?? "",
                    })}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="number"
                      className={`${controlClass} w-20 tabular-nums`}
                      placeholder={t("inventory.fields.adjustQuantity")}
                      aria-label={t("inventory.actions.adjust")}
                      onKeyDown={(e) => { if (e.key === "Enter") adjust.mutate({ ingredientId: inv.ingredientId, quantity: Number((e.target as any).value) }); }}
                    />
                    <span className="text-xs text-muted">{t("inventory.fields.enterToAdjust")}</span>
                  </div>
                </article>
              ))}
              {!inventory?.length && <DataState empty />}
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
              {!suppliers?.length && <DataState empty />}
            </div>
          )}
        </>
      )}

      {showIng && (
        <div className="modal-backdrop" onClick={() => setShowIng(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ingredient-dialog-title"
            className="w-full max-w-md space-y-3 rounded-card border border-line bg-card p-5 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="ingredient-dialog-title" className="text-lg font-semibold text-foreground">{t("inventory.actions.addIngredient")}</h2>
            <input className={controlClass} placeholder={t("common.labels.name")} value={ingForm.name} onChange={(e) => setIngForm({ ...ingForm, name: e.target.value })} aria-label={t("common.labels.name")} />
            <input className={controlClass} placeholder={t("common.labels.unit")} value={ingForm.unit} onChange={(e) => setIngForm({ ...ingForm, unit: e.target.value })} aria-label={t("common.labels.unit")} />
            <input className={`${controlClass} tabular-nums`} type="number" placeholder={t("common.labels.minStock")} value={ingForm.minStock} onChange={(e) => setIngForm({ ...ingForm, minStock: Number(e.target.value) })} aria-label={t("common.labels.minStock")} />
            <input className={`${controlClass} tabular-nums`} type="number" placeholder={t("common.labels.costPerUnit")} value={ingForm.costPerUnit} onChange={(e) => setIngForm({ ...ingForm, costPerUnit: Number(e.target.value) })} aria-label={t("common.labels.costPerUnit")} />
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setShowIng(false)} className="flex-1 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary">
                {t("common.actions.cancel")}
              </button>
              <button type="button" onClick={() => saveIng.mutate()} disabled={saveIng.isPending} className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:shadow-lift disabled:pointer-events-none disabled:opacity-50">
                {t("common.actions.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
