import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { Plus, Search } from "lucide-react";
import { DataState, PageHeader } from "../components/ui/PageStates";

const controlClass =
  "w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10";

export default function CustomersPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });

  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["customers", search], queryFn: async () => (await api.get("/customers", { params: { search } })).data });

  const save = useMutation({
    mutationFn: async () => (await api.post("/customers", form)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["customers"] }); setShow(false); setForm({ name: "", phone: "", email: "", address: "" }); },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.customers")}
        actions={
          <button
            type="button"
            onClick={() => setShow(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:-translate-y-px hover:shadow-lift"
          >
            <Plus size={16} aria-hidden="true" /> {t("common.add")}
          </button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} aria-hidden="true" />
        <input
          className={`${controlClass} pl-9`}
          placeholder={t("common.search")}
          aria-label={t("common.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {(isPending || isError) && (
        <DataState
          loading={isPending}
          error={isError}
          loadingLabel={t("common.states.loading", { defaultValue: "Loading…" })}
          errorLabel={t("customers.loadError", { defaultValue: "Could not load customers" })}
          retryLabel={t("common.actions.confirm", { defaultValue: "Try again" })}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !isError && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(data || []).map((c: any) => (
            <article key={c.id} className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="font-semibold text-foreground">{c.name}</div>
              <div className="mt-1 text-xs text-muted">{c.phone} · {c.email}</div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                <span className="text-xs text-muted">Loyalty</span>
                <span className="text-sm font-semibold text-gold tabular-nums">{c.loyaltyPoints} pts</span>
              </div>
              {c.address && <div className="mt-2 text-xs text-muted">{c.address}</div>}
            </article>
          ))}
          {!data?.length && (
            <div className="md:col-span-2 xl:col-span-3">
              <DataState empty emptyLabel={t("common.states.noResults", { defaultValue: "Nothing found" })} />
            </div>
          )}
        </div>
      )}

      {show && (
        <div className="modal-backdrop" onClick={() => setShow(false)}>
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md space-y-3 rounded-card border border-line bg-card p-5 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-foreground">{t("pos.cart.customer", { defaultValue: "Customer" })}</h2>
            <input className={controlClass} placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Name" />
            <input className={`${controlClass} tabular-nums`} placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-label="Phone" />
            <input className={controlClass} placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-label="Email" />
            <input className={controlClass} placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} aria-label="Address" />
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setShow(false)} className="flex-1 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary">
                {t("common.cancel")}
              </button>
              <button type="button" onClick={() => save.mutate()} disabled={save.isPending} className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:-translate-y-px hover:shadow-lift disabled:pointer-events-none disabled:opacity-50">
                {t("common.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
