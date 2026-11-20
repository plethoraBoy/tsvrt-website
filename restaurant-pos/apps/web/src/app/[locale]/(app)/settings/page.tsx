"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import SyncStatus from "@/components/common/SyncStatus";
import LocaleSwitcher from "@/components/layout/LocaleSwitcher";
import ThemeSwitcher from "@/components/layout/ThemeSwitcher";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/PageStates";
import api from "@/lib/api";

interface TaxConfig {
  id: string;
  name: string;
  cgst: string | number;
  sgst: string | number;
  igst: string | number;
  serviceCharge: string | number;
  active: boolean;
}

export default function SettingsPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [taxForm, setTaxForm] = useState({
    name: "",
    cgst: 0,
    sgst: 0,
    igst: 0,
    serviceCharge: 0,
    active: true,
  });

  const { data: taxes, isLoading, isError } = useQuery({
    queryKey: ["taxes"],
    queryFn: async () => (await api.get("/payments/tax-configs")).data,
  });

  const saveTax = useMutation({
    mutationFn: async () => (await api.post("/payments/tax-configs", taxForm)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxes"] });
      setTaxForm({ name: "", cgst: 0, sgst: 0, igst: 0, serviceCharge: 0, active: true });
    },
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <h1 className="page-title border-b border-line pb-5">{t("settings.title")}</h1>

      <section className="card space-y-4 p-5">
        <div className="space-y-1 border-b border-line pb-3">
          <h2 className="section-title mb-0">{t("settings.sections.appearance")}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="font-medium text-muted">{t("settings.fields.theme")}</span>
          <ThemeSwitcher />
          <span className="hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
          <span className="font-medium text-muted">{t("common.labels.language")}</span>
          <LocaleSwitcher />
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <div className="space-y-1 border-b border-line pb-3">
          <h2 className="section-title mb-0">{t("settings.tax.title")}</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input
            className="control-input"
            placeholder={t("settings.tax.name")}
            aria-label={t("settings.tax.name")}
            value={taxForm.name}
            onChange={(event) => setTaxForm({ ...taxForm, name: event.target.value })}
          />
          <input
            className="control-input tabular-nums"
            type="number"
            placeholder={t("settings.tax.cgst")}
            aria-label={t("settings.tax.cgst")}
            value={taxForm.cgst}
            onChange={(event) => setTaxForm({ ...taxForm, cgst: Number(event.target.value) })}
          />
          <input
            className="control-input tabular-nums"
            type="number"
            placeholder={t("settings.tax.sgst")}
            aria-label={t("settings.tax.sgst")}
            value={taxForm.sgst}
            onChange={(event) => setTaxForm({ ...taxForm, sgst: Number(event.target.value) })}
          />
          <input
            className="control-input tabular-nums"
            type="number"
            placeholder={t("settings.tax.igst")}
            aria-label={t("settings.tax.igst")}
            value={taxForm.igst}
            onChange={(event) => setTaxForm({ ...taxForm, igst: Number(event.target.value) })}
          />
          <input
            className="control-input tabular-nums"
            type="number"
            placeholder={t("settings.tax.serviceCharge")}
            aria-label={t("settings.tax.serviceCharge")}
            value={taxForm.serviceCharge}
            onChange={(event) =>
              setTaxForm({ ...taxForm, serviceCharge: Number(event.target.value) })
            }
          />
        </div>
        <button
          type="button"
          onClick={() => saveTax.mutate()}
          disabled={!taxForm.name}
          className="btn-primary self-start text-xs sm:text-sm"
        >
          {t("settings.tax.add")}
        </button>

        {isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
        {isError ? <ErrorState label={t("common.states.error")} /> : null}
        <ul className="divide-y divide-line border-t border-line text-sm">
          {((taxes ?? []) as TaxConfig[]).map((tax) => (
            <li key={tax.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span className="font-medium">{tax.name}</span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted tabular-nums">
                  {t("settings.tax.summary", {
                    cgst: tax.cgst,
                    sgst: tax.sgst,
                    igst: tax.igst,
                    serviceCharge: tax.serviceCharge,
                  })}
                </span>
                {tax.active ? (
                  <span className="rounded-md border border-success/30 bg-success/10 px-2 py-1 text-xs font-semibold text-success">
                    ({t("settings.tax.active")})
                  </span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        {!isLoading && !isError && !(taxes ?? []).length ? (
          <EmptyState label={t("common.states.empty")} />
        ) : null}
      </section>

      <SyncStatus />
    </div>
  );
}
