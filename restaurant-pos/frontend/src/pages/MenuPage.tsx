import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { Plus, Edit, Trash2 } from "lucide-react";
import { DataState, PageHeader } from "../components/ui/PageStates";

const controlClass =
  "w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10";

const primaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:-translate-y-px hover:shadow-lift disabled:pointer-events-none disabled:opacity-50";

export default function MenuPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>({ name: "", price: 0, categoryId: "", isVeg: true, available: true, taxRate: 5, station: "MAIN", description: "" });

  const { data: categories, isPending: categoriesLoading, isError: categoriesError, refetch: refetchCategories } = useQuery({ queryKey: ["categories"], queryFn: async () => (await api.get("/categories")).data });
  const { data: items, isPending: itemsLoading, isError: itemsError, refetch: refetchItems } = useQuery({ queryKey: ["menuItems"], queryFn: async () => (await api.get("/menu-items")).data });

  const save = useMutation({
    mutationFn: async () => {
      if (editing?.id) return (await api.put(`/menu-items/${editing.id}`, form)).data;
      return (await api.post("/menu-items", form)).data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["menuItems"] }); setEditing(null); },
  });

  const del = useMutation({
    mutationFn: async (id: string) => (await api.delete(`/menu-items/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["menuItems"] }),
  });

  const openNew = () => { setForm({ name: "", price: 0, categoryId: categories?.[0]?.id, isVeg: true, available: true, taxRate: 5, station: "MAIN", description: "" }); setEditing({}); };
  const openEdit = (it: any) => { setForm({ name: it.name, price: it.price, categoryId: it.categoryId, isVeg: it.isVeg, available: it.available, taxRate: it.taxRate, station: it.station, description: it.description }); setEditing(it); };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.menu")}
        description={t("pos.categories", { defaultValue: "Manage your menu and categories" })}
        actions={
          <button type="button" onClick={openNew} className={primaryButtonClass}>
            <Plus size={16} aria-hidden="true" /> {t("common.add")}
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(categories || []).map((c: any) => (
          <span key={c.id} className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted">
            {c.name} <span className="font-semibold text-foreground tabular-nums">({c.items?.length || 0})</span>
          </span>
        ))}
        {categoriesLoading && <span className="text-xs text-muted">{t("common.states.loading", { defaultValue: "Loading…" })}</span>}
        {categoriesError && (
          <button type="button" onClick={() => void refetchCategories()} className="text-xs font-semibold text-danger hover:underline">
            {t("menu.loadError", { defaultValue: "Could not load categories. Try again." })}
          </button>
        )}
      </div>

      {(itemsLoading || itemsError) && (
        <DataState
          loading={itemsLoading}
          error={itemsError}
          loadingLabel={t("common.states.loading", { defaultValue: "Loading…" })}
          errorLabel={t("menu.loadError", { defaultValue: "Could not load the menu" })}
          retryLabel={t("common.actions.confirm", { defaultValue: "Try again" })}
          onRetry={() => void refetchItems()}
        />
      )}

      {!itemsLoading && !itemsError && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(items || []).map((it: any) => (
            <article key={it.id} className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-foreground">{it.name}</div>
                  <div className="mt-1 text-xs text-muted">
                    {it.category?.name} · {it.isVeg ? "Veg" : "Non-Veg"} · {it.station}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(it)}
                    aria-label={t("common.edit", { defaultValue: "Edit" })}
                    className="rounded-lg p-1.5 text-muted transition hover:bg-surface hover:text-primary"
                  >
                    <Edit size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => del.mutate(it.id)}
                    aria-label={t("common.delete", { defaultValue: "Delete" })}
                    className="rounded-lg p-1.5 text-danger transition hover:bg-danger/10"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-lg font-semibold text-primary tabular-nums">₹{it.price}</span>
                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                  it.available
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-danger/30 bg-danger/10 text-danger"
                }`}>
                  {it.available ? "Available" : "Unavailable"}
                </span>
              </div>
            </article>
          ))}
          {!items?.length && (
            <div className="md:col-span-2 xl:col-span-3">
              <DataState empty emptyLabel={t("common.states.noResults", { defaultValue: "Nothing found" })} />
            </div>
          )}
        </div>
      )}

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md space-y-3 rounded-card border border-line bg-card p-5 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-foreground">{editing.id ? t("common.edit") : t("common.add")}</h2>
            <input className={controlClass} placeholder={t("common.name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label={t("common.name")} />
            <select className={controlClass} value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} aria-label={t("pos.categories", { defaultValue: "Category" })}>
              {(categories || []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input className={`${controlClass} tabular-nums`} type="number" placeholder={t("common.price")} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} aria-label={t("common.price")} />
            <input className={`${controlClass} tabular-nums`} type="number" placeholder="Tax %" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} aria-label="Tax %" />
            <select className={controlClass} value={form.station} onChange={(e) => setForm({ ...form, station: e.target.value })} aria-label="Station">
              {["MAIN", "GRILL", "BEVERAGES", "DESSERTS", "BAKERY"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <textarea className={controlClass} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} aria-label="Description" />
            <div className="flex flex-wrap gap-4 text-sm text-foreground">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.isVeg} onChange={(e) => setForm({ ...form, isVeg: e.target.checked })} className="h-4 w-4 accent-primary" /> Veg
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} className="h-4 w-4 accent-primary" /> Available
              </label>
            </div>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setEditing(null)} className="flex-1 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary">
                {t("common.cancel")}
              </button>
              <button type="button" onClick={() => save.mutate()} disabled={save.isPending} className={`${primaryButtonClass} flex-1`}>
                {t("common.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
