import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { useThemeStore } from "../store/themeStore";
import { useLocaleStore } from "../store/localeStore";
import type { Theme } from "../store/themeStore";
import { DataState, PageHeader, Panel } from "../components/ui/PageStates";

const controlClass =
  "rounded-xl border border-line bg-surface px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10";

export default function SettingsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  const [taxForm, setTaxForm] = useState({ name: "GST 5%", cgst: 2.5, sgst: 2.5, igst: 0, serviceCharge: 0, active: true });

  const { data: taxes, isPending, isError, refetch } = useQuery({ queryKey: ["taxes"], queryFn: async () => (await api.get("/payments/tax-configs")).data });
  const saveTax = useMutation({
    mutationFn: async () => (await api.post("/payments/tax-configs", taxForm)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["taxes"] }),
  });

  return (
    <div className="space-y-6">
      <PageHeader title={t("nav.settings")} description={t("settings.description", { defaultValue: "Appearance, language and tax configuration" })} />

      <Panel title="Appearance" description={t("settings.appearanceHint", { defaultValue: "Choose how the terminal looks and reads" })}>
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            Theme
            <select className={`${controlClass} min-w-44`} value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
              <option value="modern">Modern</option>
              <option value="tamil-heritage">Tamil Heritage</option>
              <option value="vintage">Vintage</option>
              <option value="classic">Classic</option>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            Language
            <select className={`${controlClass} min-w-32`} value={locale} onChange={(e) => setLocale(e.target.value as "en" | "ta")}>
              <option value="en">English</option>
              <option value="ta">தமிழ்</option>
            </select>
          </label>
        </div>
      </Panel>

      <Panel title="Tax Configuration (GST)">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <input className={controlClass} placeholder="Name" value={taxForm.name} onChange={(e) => setTaxForm({ ...taxForm, name: e.target.value })} aria-label="Name" />
          <input className={`${controlClass} tabular-nums`} type="number" placeholder="CGST %" value={taxForm.cgst} onChange={(e) => setTaxForm({ ...taxForm, cgst: Number(e.target.value) })} aria-label="CGST %" />
          <input className={`${controlClass} tabular-nums`} type="number" placeholder="SGST %" value={taxForm.sgst} onChange={(e) => setTaxForm({ ...taxForm, sgst: Number(e.target.value) })} aria-label="SGST %" />
          <input className={`${controlClass} tabular-nums`} type="number" placeholder="IGST %" value={taxForm.igst} onChange={(e) => setTaxForm({ ...taxForm, igst: Number(e.target.value) })} aria-label="IGST %" />
          <input className={`${controlClass} tabular-nums`} type="number" placeholder="Service Charge %" value={taxForm.serviceCharge} onChange={(e) => setTaxForm({ ...taxForm, serviceCharge: Number(e.target.value) })} aria-label="Service Charge %" />
        </div>
        <button
          type="button"
          onClick={() => saveTax.mutate()}
          disabled={saveTax.isPending}
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:-translate-y-px hover:shadow-lift disabled:pointer-events-none disabled:opacity-50"
        >
          Add Tax Config
        </button>

        <div className="mt-4">
          {(isPending || isError) && (
            <DataState
              loading={isPending}
              error={isError}
              loadingLabel={t("common.states.loading", { defaultValue: "Loading…" })}
              errorLabel={t("settings.loadError", { defaultValue: "Could not load tax configs" })}
              retryLabel={t("common.actions.confirm", { defaultValue: "Try again" })}
              onRetry={() => void refetch()}
            />
          )}
          {!isPending && !isError && (
            <ul className="space-y-1 text-sm">
              {(taxes || []).map((tx: any) => (
                <li key={tx.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-0">
                  <span className="font-medium text-foreground">{tx.name}</span>
                  <span className="text-muted tabular-nums">
                    CGST {tx.cgst}% · SGST {tx.sgst}% · IGST {tx.igst}% · SC {tx.serviceCharge}%
                  </span>
                  {tx.active && (
                    <span className="rounded-full border border-success/30 bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                      active
                    </span>
                  )}
                </li>
              ))}
              {!taxes?.length && <li className="py-4 text-center text-sm text-muted">{t("common.states.noResults", { defaultValue: "Nothing found" })}</li>}
            </ul>
          )}
        </div>
      </Panel>
    </div>
  );
}
