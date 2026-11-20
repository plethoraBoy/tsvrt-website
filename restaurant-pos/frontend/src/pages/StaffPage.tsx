import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { DataState, PageHeader } from "../components/ui/PageStates";

const controlClass =
  "w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10";

export default function StaffPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "password123", roleId: "", branchId: "" });

  const { data: users, isPending, isError, refetch } = useQuery({ queryKey: ["users"], queryFn: async () => (await api.get("/users")).data });
  const { data: roles } = useQuery({ queryKey: ["roles"], queryFn: async () => (await api.get("/users/roles")).data });
  const { data: branches } = useQuery({ queryKey: ["branches"], queryFn: async () => (await api.get("/branches")).data });

  const save = useMutation({
    mutationFn: async () => (await api.post("/users", form)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); setShow(false); },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.staff")}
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

      {(isPending || isError) && (
        <DataState
          loading={isPending}
          error={isError}
          loadingLabel={t("common.states.loading", { defaultValue: "Loading…" })}
          errorLabel={t("staff.loadError", { defaultValue: "Could not load staff" })}
          retryLabel={t("common.actions.confirm", { defaultValue: "Try again" })}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !isError && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(users || []).map((u: any) => (
            <article key={u.id} className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="font-semibold text-foreground">{u.name}</div>
              <div className="mt-1 text-xs text-muted">{u.email}</div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <span className="text-xs text-muted">{u.role?.name} · {u.branch?.name || "All branches"}</span>
                <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${
                  u.active
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-danger/30 bg-danger/10 text-danger"
                }`}>
                  {u.active ? "Active" : "Inactive"}
                </span>
              </div>
            </article>
          ))}
          {!users?.length && (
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
            <h2 className="text-lg font-semibold text-foreground">{t("nav.staff")}</h2>
            <input className={controlClass} placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Name" />
            <input className={controlClass} placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-label="Email" />
            <input className={controlClass} type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} aria-label="Password" />
            <select className={controlClass} value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} aria-label="Role">
              <option value="">Select Role</option>
              {(roles || []).map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <select className={controlClass} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} aria-label="Branch">
              <option value="">All Branches</option>
              {(branches || []).map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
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
