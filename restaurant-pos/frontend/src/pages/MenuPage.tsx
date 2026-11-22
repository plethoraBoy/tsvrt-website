import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { resolveApiMessage } from "@restaurant-pos/shared";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle, Plus, Edit, Trash2 } from "lucide-react";
import { DataState, PageHeader } from "../components/ui/PageStates";
import { useLocaleStore } from "../store/localeStore";
import { useFormatters } from "../lib/format";

const controlClass = "control-input";

const primaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:shadow-lift disabled:pointer-events-none disabled:opacity-50";

const stationKeys: Record<string, string> = {
  MAIN: "menu.stations.MAIN",
  GRILL: "menu.stations.GRILL",
  BEVERAGES: "menu.stations.BEVERAGES",
  DESSERTS: "menu.stations.DESSERTS",
  BAKERY: "menu.stations.BAKERY",
};

export default function MenuPage() {
  const { t } = useTranslation();
  const locale = useLocaleStore((state) => state.locale);
  const { currency, number } = useFormatters();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>({ name: "", price: 0, categoryId: "", isVeg: true, available: true, taxRate: 5, station: "MAIN", description: "" });
  const [banner, setBanner] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const { data: categories, isPending: categoriesLoading, error: categoriesError, refetch: refetchCategories } = useQuery({ queryKey: ["categories"], queryFn: async () => (await api.get("/categories")).data });
  const { data: items, isPending: itemsLoading, error: itemsError, refetch: refetchItems } = useQuery({ queryKey: ["menuItems"], queryFn: async () => (await api.get("/menu-items")).data });

  const save = useMutation({
    mutationFn: async () => {
      if (editing?.id) return (await api.put(`/menu-items/${editing.id}`, form)).data;
      return (await api.post("/menu-items", form)).data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["menuItems"] });
      setEditing(null);
      setBanner({ kind: "success", text: t("common.states.success") });
    },
    onError: (error) => setBanner({ kind: "error", text: resolveApiMessage(locale, error) }),
  });

  const del = useMutation({
    mutationFn: async (id: string) => (await api.delete(`/menu-items/${id}`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["menuItems"] });
      setBanner({ kind: "success", text: t("common.states.success") });
    },
    onError: (error) => setBanner({ kind: "error", text: resolveApiMessage(locale, error) }),
  });

  const openNew = () => { setForm({ name: "", price: 0, categoryId: categories?.[0]?.id, isVeg: true, available: true, taxRate: 5, station: "MAIN", description: "" }); setEditing({}); };
  const openEdit = (it: any) => { setForm({ name: it.name, price: it.price, categoryId: it.categoryId, isVeg: it.isVeg, available: it.available, taxRate: it.taxRate, station: it.station, description: it.description }); setEditing(it); };
  const stationLabel = (value: string) => {
    const key = stationKeys[value];
    return key ? t(key) : value;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.menu")}
        actions={
          <button type="button" onClick={openNew} className={primaryButtonClass}>
            <Plus size={16} aria-hidden="true" /> {t("menu.addItem")}
          </button>
        }
      />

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
        {(categories || []).map((c: any) => (
          <span key={c.id} className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted">
            {c.name} <span className="font-semibold text-foreground tabular-nums">({number(c.items?.length || 0)})</span>
          </span>
        ))}
        {categoriesLoading && <span className="text-xs text-muted">{t("common.states.loading")}</span>}
        {categoriesError && (
          <button
            type="button"
            onClick={() => void refetchCategories()}
            aria-label={`${t("menu.title")} ${t("common.actions.retry")}`}
            className="text-xs font-semibold text-danger hover:underline"
          >
            {t("common.actions.retry")}
          </button>
        )}
      </div>

      {(itemsLoading || itemsError) && (
        <DataState
          loading={itemsLoading}
          error={itemsError}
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
                    {it.category?.name} · {it.isVeg ? t("menu.values.veg") : t("menu.values.nonVeg")} · {stationLabel(it.station)}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(it)}
                    aria-label={t("common.actions.edit")}
                    className="rounded-lg p-1.5 text-muted transition hover:bg-surface hover:text-primary"
                  >
                    <Edit size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => del.mutate(it.id)}
                    aria-label={t("common.actions.delete")}
                    className="rounded-lg p-1.5 text-danger transition hover:bg-danger/10"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-lg font-semibold text-primary tabular-nums">{currency(it.price)}</span>
                <span className={`status-badge px-2.5 py-1 ${it.available ? "status-success" : "status-danger"}`}>
                  {it.available ? t("menu.values.available") : t("menu.values.unavailable")}
                </span>
              </div>
            </article>
          ))}
          {!items?.length && <DataState empty />}
        </div>
      )}

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="menu-item-dialog-title"
            className="w-full max-w-md space-y-3 rounded-card border border-line bg-card p-5 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="menu-item-dialog-title" className="text-lg font-semibold text-foreground">
              {editing.id ? t("common.actions.edit") : t("menu.addItem")}
            </h2>
            <input className={controlClass} placeholder={t("common.labels.name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label={t("common.labels.name")} />
            <select className={controlClass} value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} aria-label={t("menu.fields.category")}>
              {(categories || []).map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input className={`${controlClass} tabular-nums`} type="number" placeholder={t("menu.fields.price")} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} aria-label={t("menu.fields.price")} />
            <input className={`${controlClass} tabular-nums`} type="number" placeholder={t("menu.taxPercent")} value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} aria-label={t("menu.taxPercent")} />
            <select className={controlClass} value={form.station} onChange={(e) => setForm({ ...form, station: e.target.value })} aria-label={t("menu.fields.station")}>
              {["MAIN", "GRILL", "BEVERAGES", "DESSERTS", "BAKERY"].map((s) => (
                <option key={s} value={s}>{stationLabel(s)}</option>
              ))}
            </select>
            <textarea className={controlClass} placeholder={t("menu.description")} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} aria-label={t("menu.description")} />
            <div className="flex flex-wrap gap-4 text-sm text-foreground">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.isVeg} onChange={(e) => setForm({ ...form, isVeg: e.target.checked })} className="h-4 w-4 accent-primary" /> {t("menu.fields.veg")}
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} className="h-4 w-4 accent-primary" /> {t("menu.fields.available")}
              </label>
            </div>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setEditing(null)} className="flex-1 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary">
                {t("common.actions.cancel")}
              </button>
              <button type="button" onClick={() => save.mutate()} disabled={save.isPending} className={`${primaryButtonClass} flex-1`}>
                {t("common.actions.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
