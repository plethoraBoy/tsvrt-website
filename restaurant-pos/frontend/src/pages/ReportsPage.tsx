import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useTranslation } from "react-i18next";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { DataState, PageHeader, Panel } from "../components/ui/PageStates";
import { useFormatters } from "../lib/format";
import { localizeEnum } from "../lib/localizeEnum";

const TODAY_ISO = new Date().toISOString().slice(0, 10);
const WEEK_AGO_ISO = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

export default function ReportsPage() {
  const { t } = useTranslation();
  const { currency, number } = useFormatters();
  const branchId = useAuthStore((s) => s.user?.branchId);
  const [from, setFrom] = useState(WEEK_AGO_ISO);
  const [to, setTo] = useState(TODAY_ISO);

  const { data, isPending, error, refetch } = useQuery({ queryKey: ["sales", branchId, from, to], queryFn: async () => (await api.get("/reports/sales", { params: { branchId, from, to } })).data });

  const byDayData = Object.entries(data?.byDay || {}).map(([k, v]) => ({ date: k, sales: v }));

  const exportCsv = () => {
    const rows = [[t("common.labels.date"), t("reports.businessSummary.kpi.sales")], ...byDayData.map((r: any) => [r.date, r.sales])];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "sales.csv"; a.click();
  };

  const dateInputClass = "control-input w-auto tabular-nums";

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.reports")}
        actions={
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:shadow-lift"
          >
            {t("reports.actions.exportCsv")}
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <input type="date" className={dateInputClass} value={from} onChange={(e) => setFrom(e.target.value)} aria-label={t("common.labels.from")} />
        <span className="text-sm text-muted">{t("common.labels.to")}</span>
        <input type="date" className={dateInputClass} value={to} onChange={(e) => setTo(e.target.value)} aria-label={t("common.labels.to")} />
      </div>

      {(isPending || error) && (
        <DataState
          loading={isPending}
          error={error}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !error && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="text-xs font-medium uppercase tracking-wide text-muted">{t("reports.cards.grossSales")}</div>
              <div className="mt-2 text-2xl font-semibold text-foreground tabular-nums">{currency(data?.totalSales || 0)}</div>
            </div>
            <div className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="text-xs font-medium uppercase tracking-wide text-muted">{t("reports.cards.orders")}</div>
              <div className="mt-2 text-2xl font-semibold text-foreground tabular-nums">{number(data?.totalOrders || 0)}</div>
            </div>
            <div className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="text-xs font-medium uppercase tracking-wide text-muted">{t("reports.cards.averageOrder")}</div>
              <div className="mt-2 text-2xl font-semibold text-foreground tabular-nums">{currency(data?.avgOrderValue || 0)}</div>
            </div>
          </div>

          <Panel title={t("reports.sections.salesByDay")}>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byDayData}>
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "var(--surface)" }} />
                  <Bar dataKey="sales" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            {!byDayData.length && <p className="mt-2 text-sm text-muted">{t("reports.businessSummary.sales.empty")}</p>}
          </Panel>

          <div className="grid gap-4 md:grid-cols-2">
            <Panel title={t("reports.sections.topItems")}>
              <ul className="space-y-2 text-sm">
                {(data?.topItems || []).map((it: any, i: number) => (
                  <li key={i} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface/50 px-3 py-2">
                    <span className="text-foreground">{it.name}</span>
                    <span className="text-muted tabular-nums">
                      {number(it.qty)} {t("reports.labels.sold")} · {currency(it.revenue)}
                    </span>
                  </li>
                ))}
                {!data?.topItems?.length && <li className="text-sm text-muted">{t("reports.businessSummary.sales.empty")}</li>}
              </ul>
            </Panel>
            <Panel title={t("reports.sections.paymentBreakdown")}>
              <ul className="space-y-2 text-sm">
                {Object.entries(data?.paymentBreakdown || {}).map(([k, v]: any) => (
                  <li key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface/50 px-3 py-2">
                    <span className="text-foreground">{localizeEnum(t, "orders.methods", k)}</span>
                    <span className="font-semibold text-primary tabular-nums">{currency(v)}</span>
                  </li>
                ))}
                {!Object.keys(data?.paymentBreakdown || {}).length && <li className="text-sm text-muted">{t("reports.businessSummary.sales.empty")}</li>}
              </ul>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
