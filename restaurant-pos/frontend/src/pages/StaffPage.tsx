import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { resolveApiMessage } from "@restaurant-pos/shared";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle, Plus } from "lucide-react";
import { DataState, PageHeader } from "../components/ui/PageStates";
import { useLocaleStore } from "../store/localeStore";

const controlClass = "control-input";

export default function StaffPage() {
  const { t } = useTranslation();
  const locale = useLocaleStore((state) => state.locale);
  const qc = useQueryClient();
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", roleId: "", branchId: "" });
  const [banner, setBanner] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const { data: users, isPending, error, refetch } = useQuery({ queryKey: ["users"], queryFn: async () => (await api.get("/users")).data });
  const { data: roles } = useQuery({ queryKey: ["roles"], queryFn: async () => (await api.get("/users/roles")).data });
  const { data: branches } = useQuery({ queryKey: ["branches"], queryFn: async () => (await api.get("/branches")).data });

  const save = useMutation({
    mutationFn: async () => (await api.post("/users", form)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      setShow(false);
      setBanner({ kind: "success", text: t("common.states.success") });
    },
    onError: (mutationError) => setBanner({ kind: "error", text: resolveApiMessage(locale, mutationError) }),
  });

  const submit = () => {
    if (!form.password.trim()) {
      setBanner({ kind: "error", text: t("validation.password.min") });
      return;
    }
    save.mutate();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.staff")}
        actions={
          <button
            type="button"
            onClick={() => setShow(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:shadow-lift"
          >
            <Plus size={16} aria-hidden="true" /> {t("staff.addMember")}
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

      {(isPending || error) && (
        <DataState
          loading={isPending}
          error={error}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !error && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(users || []).map((u: any) => (
            <article key={u.id} className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="font-semibold text-foreground">{u.name}</div>
              <div className="mt-1 text-xs text-muted">{u.email}</div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <span className="text-xs text-muted">{u.role?.name} · {u.branch?.name || t("common.labels.allBranches")}</span>
                <span className={`status-badge ${u.active ? "status-success" : "status-danger"}`}>
                  {u.active ? t("common.labels.active") : t("common.labels.inactive")}
                </span>
              </div>
            </article>
          ))}
          {!users?.length && <DataState empty />}
        </div>
      )}

      {show && (
        <div className="modal-backdrop" onClick={() => setShow(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="staff-dialog-title"
            className="w-full max-w-md space-y-3 rounded-card border border-line bg-card p-5 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="staff-dialog-title" className="text-lg font-semibold text-foreground">{t("staff.addMember")}</h2>
            <input className={controlClass} placeholder={t("common.labels.name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label={t("common.labels.name")} />
            <input className={controlClass} placeholder={t("common.labels.email")} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-label={t("common.labels.email")} />
            <input className={controlClass} type="password" placeholder={t("auth.password")} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} aria-label={t("auth.password")} />
            <select className={controlClass} value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} aria-label={t("common.labels.role")}>
              <option value="">{t("staff.selectRole")}</option>
              {(roles || []).map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <select className={controlClass} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} aria-label={t("common.labels.branch")}>
              <option value="">{t("common.labels.allBranches")}</option>
              {(branches || []).map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setShow(false)} className="flex-1 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary">
                {t("common.actions.cancel")}
              </button>
              <button type="button" onClick={submit} disabled={save.isPending} className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:shadow-lift disabled:pointer-events-none disabled:opacity-50">
                {t("common.actions.save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
