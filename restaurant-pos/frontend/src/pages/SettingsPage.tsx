import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { resolveApiMessage } from "@restaurant-pos/shared";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle } from "lucide-react";
import { useThemeStore } from "../store/themeStore";
import { useLocaleStore } from "../store/localeStore";
import type { Theme } from "../store/themeStore";
import { DataState, PageHeader, Panel } from "../components/ui/PageStates";

const controlClass = "control-input";

const themeKeys: Record<Theme, string> = {
  modern: "themes.modern",
  "tamil-heritage": "themes.tamil-heritage",
  vintage: "themes.vintage",
  classic: "themes.classic",
  dark: "appearance.dark",
  light: "appearance.light",
};

export default function SettingsPage() {
  const { t } = useTranslation();
  const locale = useLocaleStore((state) => state.locale);
  const setLocale = useLocaleStore((state) => state.setLocale);
  const qc = useQueryClient();
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const [taxForm, setTaxForm] = useState({ name: "GST 5%", cgst: 2.5, sgst: 2.5, igst: 0, serviceCharge: 0, active: true });
  const [banner, setBanner] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const { data: taxes, isPending, error, refetch } = useQuery({ queryKey: ["taxes"], queryFn: async () => (await api.get("/payments/tax-configs")).data });
  const saveTax = useMutation({
    mutationFn: async () => (await api.post("/payments/tax-configs", taxForm)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["taxes"] });
      setBanner({ kind: "success", text: t("common.states.success") });
    },
    onError: (mutationError) => setBanner({ kind: "error", text: resolveApiMessage(locale, mutationError) }),
  });

  const themeOptions: Theme[] = ["modern", "tamil-heritage", "vintage", "classic", "dark", "light"];

  return (
    <div className="space-y-6">
      <PageHeader title={t("nav.settings")} description={t("business.settings.subtitle")} />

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

      <Panel title={t("appearance.label")} description={t("themeBuilder.subtitle")}>
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            {t("settings.fields.theme")}
            <select className={`${controlClass} min-w-44`} value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
              {themeOptions.map((value) => (
                <option key={value} value={value}>{t(themeKeys[value])}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
            {t("common.labels.language")}
            <select className={`${controlClass} min-w-32`} value={locale} onChange={(e) => setLocale(e.target.value as "en" | "ta")}>
              <option value="en">{t("languages.en")}</option>
              <option value="ta">{t("languages.ta")}</option>
            </select>
          </label>
        </div>
      </Panel>

      <Panel title={t("settings.tax.title")}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <input className={controlClass} placeholder={t("settings.tax.name")} value={taxForm.name} onChange={(e) => setTaxForm({ ...taxForm, name: e.target.value })} aria-label={t("settings.tax.name")} />
          <input className={`${controlClass} tabular-nums`} type="number" placeholder={t("settings.tax.cgst")} value={taxForm.cgst} onChange={(e) => setTaxForm({ ...taxForm, cgst: Number(e.target.value) })} aria-label={t("settings.tax.cgst")} />
          <input className={`${controlClass} tabular-nums`} type="number" placeholder={t("settings.tax.sgst")} value={taxForm.sgst} onChange={(e) => setTaxForm({ ...taxForm, sgst: Number(e.target.value) })} aria-label={t("settings.tax.sgst")} />
          <input className={`${controlClass} tabular-nums`} type="number" placeholder={t("settings.tax.igst")} value={taxForm.igst} onChange={(e) => setTaxForm({ ...taxForm, igst: Number(e.target.value) })} aria-label={t("settings.tax.igst")} />
          <input className={`${controlClass} tabular-nums`} type="number" placeholder={t("settings.tax.serviceCharge")} value={taxForm.serviceCharge} onChange={(e) => setTaxForm({ ...taxForm, serviceCharge: Number(e.target.value) })} aria-label={t("settings.tax.serviceCharge")} />
        </div>
        <button
          type="button"
          onClick={() => saveTax.mutate()}
          disabled={saveTax.isPending}
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:shadow-lift disabled:pointer-events-none disabled:opacity-50"
        >
          {t("settings.tax.add")}
        </button>

        <div className="mt-4">
          {(isPending || error) && (
            <DataState
              loading={isPending}
              error={error}
              onRetry={() => void refetch()}
            />
          )}
          {!isPending && !error && (
            <ul className="space-y-1 text-sm">
              {(taxes || []).map((tx: any) => (
                <li key={tx.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 last:border-0">
                  <span className="font-medium text-foreground">{tx.name}</span>
                  <span className="text-muted tabular-nums">
                    {t("settings.tax.summary", {
                      cgst: tx.cgst,
                      sgst: tx.sgst,
                      igst: tx.igst,
                      serviceCharge: tx.serviceCharge,
                    })}
                  </span>
                  {tx.active && (
                    <span className="status-badge status-success">
                      {t("settings.tax.active")}
                    </span>
                  )}
                </li>
              ))}
              {!taxes?.length && <DataState empty />}
            </ul>
          )}
        </div>
      </Panel>
    </div>
  );
}
