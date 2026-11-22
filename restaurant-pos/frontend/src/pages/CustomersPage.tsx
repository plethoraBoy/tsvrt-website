import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { resolveApiMessage } from "@restaurant-pos/shared";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle, Plus, Search } from "lucide-react";
import { DataState, PageHeader } from "../components/ui/PageStates";
import { useLocaleStore } from "../store/localeStore";

const controlClass = "control-input";

export default function CustomersPage() {
  const { t } = useTranslation();
  const locale = useLocaleStore((state) => state.locale);
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [banner, setBanner] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const { data, isPending, error, refetch } = useQuery({ queryKey: ["customers", search], queryFn: async () => (await api.get("/customers", { params: { search } })).data });

  const save = useMutation({
    mutationFn: async () => (await api.post("/customers", form)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      setShow(false);
      setForm({ name: "", phone: "", email: "", address: "" });
      setBanner({ kind: "success", text: t("common.states.success") });
    },
    onError: (mutationError) => setBanner({ kind: "error", text: resolveApiMessage(locale, mutationError) }),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.customers")}
        actions={
          <button
            type="button"
            onClick={() => setShow(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:shadow-lift"
          >
            <Plus size={16} aria-hidden="true" /> {t("customers.addCustomer")}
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

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} aria-hidden="true" />
        <input
          className={`${controlClass} pl-9`}
          placeholder={t("common.actions.search")}
          aria-label={t("common.actions.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {(isPending || error) && (
        <DataState
          loading={isPending}
          error={error}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !error && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(data || []).map((c: any) => (
            <article key={c.id} className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="font-semibold text-foreground">{c.name}</div>
              <div className="mt-1 text-xs text-muted">{c.phone} · {c.email}</div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                <span className="text-xs text-muted">{t("customers.fields.loyaltyPoints")}</span>
                <span className="text-sm font-semibold text-gold tabular-nums">
                  {t("customers.loyalty", { points: c.loyaltyPoints ?? 0 })}
                </span>
              </div>
              {c.address && <div className="mt-2 text-xs text-muted">{c.address}</div>}
            </article>
          ))}
          {!data?.length && <DataState empty />}
        </div>
      )}

      {show && (
        <div className="modal-backdrop" onClick={() => setShow(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-dialog-title"
            className="w-full max-w-md space-y-3 rounded-card border border-line bg-card p-5 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="customer-dialog-title" className="text-lg font-semibold text-foreground">{t("customers.addCustomer")}</h2>
            <input className={controlClass} placeholder={t("common.labels.name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label={t("common.labels.name")} />
            <input className={`${controlClass} tabular-nums`} placeholder={t("common.labels.phone")} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-label={t("common.labels.phone")} />
            <input className={controlClass} placeholder={t("common.labels.email")} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-label={t("common.labels.email")} />
            <input className={controlClass} placeholder={t("common.labels.address")} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} aria-label={t("common.labels.address")} />
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setShow(false)} className="flex-1 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary">
                {t("common.actions.cancel")}
              </button>
              <button type="button" onClick={() => save.mutate()} disabled={save.isPending} className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:shadow-lift disabled:pointer-events-none disabled:opacity-50">
                {t("common.actions.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
