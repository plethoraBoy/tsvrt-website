"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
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

export default function TaxesPage() {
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
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("settings.tax.title")}</h1>
          <p className="mt-1 text-sm text-muted">{t("settings.sections.tax")}</p>
        </div>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2 className="section-title">{t("settings.tax.title")}</h2>
        </div>
        <div className="panel-body space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block min-w-0">
              <span className="field-label">{t("settings.tax.name")}</span>
              <input
                className="control-input w-full min-w-0"
                placeholder={t("settings.tax.name")}
                aria-label={t("settings.tax.name")}
                value={taxForm.name}
                onChange={(event) => setTaxForm({ ...taxForm, name: event.target.value })}
              />
            </label>
            <label className="block min-w-0">
              <span className="field-label">{t("settings.tax.cgst")}</span>
              <input
                className="control-input w-full min-w-0 tabular-nums"
                type="number"
                placeholder={t("settings.tax.cgst")}
                aria-label={t("settings.tax.cgst")}
                value={taxForm.cgst}
                onChange={(event) => setTaxForm({ ...taxForm, cgst: Number(event.target.value) })}
              />
            </label>
            <label className="block min-w-0">
              <span className="field-label">{t("settings.tax.sgst")}</span>
              <input
                className="control-input w-full min-w-0 tabular-nums"
                type="number"
                placeholder={t("settings.tax.sgst")}
                aria-label={t("settings.tax.sgst")}
                value={taxForm.sgst}
                onChange={(event) => setTaxForm({ ...taxForm, sgst: Number(event.target.value) })}
              />
            </label>
            <label className="block min-w-0">
              <span className="field-label">{t("settings.tax.igst")}</span>
              <input
                className="control-input w-full min-w-0 tabular-nums"
                type="number"
                placeholder={t("settings.tax.igst")}
                aria-label={t("settings.tax.igst")}
                value={taxForm.igst}
                onChange={(event) => setTaxForm({ ...taxForm, igst: Number(event.target.value) })}
              />
            </label>
            <label className="block min-w-0">
              <span className="field-label">{t("settings.tax.serviceCharge")}</span>
              <input
                className="control-input w-full min-w-0 tabular-nums"
                type="number"
                placeholder={t("settings.tax.serviceCharge")}
                aria-label={t("settings.tax.serviceCharge")}
                value={taxForm.serviceCharge}
                onChange={(event) =>
                  setTaxForm({ ...taxForm, serviceCharge: Number(event.target.value) })
                }
              />
            </label>
          </div>

          <div className="toolbar">
            <button
              type="button"
              onClick={() => saveTax.mutate()}
              disabled={!taxForm.name || saveTax.isPending}
              className="btn-primary"
            >
              {t("settings.tax.add")}
            </button>
          </div>

          {isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
          {isError ? <ErrorState label={t("common.states.error")} /> : null}

          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line">
            <ul className="divide-y divide-line text-sm">
              {((taxes ?? []) as TaxConfig[]).map((tax) => (
                <li key={tax.id} className="flex flex-wrap items-center justify-between gap-3 bg-card px-4 py-3">
                  <div className="min-w-0">
                    <div className="font-medium text-foreground">{tax.name}</div>
                    <div className="mt-0.5 text-xs text-muted tabular-nums">
                      {t("settings.tax.summary", {
                        cgst: tax.cgst,
                        sgst: tax.sgst,
                        igst: tax.igst,
                        serviceCharge: tax.serviceCharge,
                      })}
                    </div>
                  </div>
                  {tax.active ? (
                    <span className="status-badge status-success">{t("settings.tax.active")}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          {!isLoading && !isError && !(taxes ?? []).length ? (
            <EmptyState label={t("common.states.empty")} />
          ) : null}
        </div>
      </section>
    </div>
  );
}