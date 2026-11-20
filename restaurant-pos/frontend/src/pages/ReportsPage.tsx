import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { useTranslation } from "react-i18next";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { DataState, PageHeader, Panel } from "../components/ui/PageStates";

export default function ReportsPage() {
  const { t } = useTranslation();
  const branchId = useAuthStore((s) => s.user?.branchId);
  const [from, setFrom] = useState(new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));

  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["sales", branchId, from, to], queryFn: async () => (await api.get("/reports/sales", { params: { branchId, from, to } })).data });

  const byDayData = Object.entries(data?.byDay || {}).map(([k, v]) => ({ date: k, sales: v }));

  const exportCsv = () => {
    const rows = [["Date", "Sales"], ...byDayData.map((r: any) => [r.date, r.sales])];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "sales.csv"; a.click();
  };

  const dateInputClass =
    "rounded-xl border border-line bg-surface px-3 py-2 text-sm text-foreground tabular-nums outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.reports")}
        actions={
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast shadow-card transition hover:-translate-y-px hover:shadow-lift"
          >
            Export CSV
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <input type="date" className={dateInputClass} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        <span className="text-sm text-muted">to</span>
        <input type="date" className={dateInputClass} value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
      </div>

      {(isPending || isError) && (
        <DataState
          loading={isPending}
          error={isError}
          loadingLabel={t("common.states.loading", { defaultValue: "Loading…" })}
          errorLabel={t("reports.loadError", { defaultValue: "Could not load reports" })}
          retryLabel={t("common.actions.confirm", { defaultValue: "Try again" })}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !isError && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="text-xs font-medium uppercase tracking-wide text-muted">Total Sales</div>
              <div className="mt-2 text-2xl font-semibold text-foreground tabular-nums">₹{(data?.totalSales || 0).toFixed(2)}</div>
            </div>
            <div className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="text-xs font-medium uppercase tracking-wide text-muted">Total Orders</div>
              <div className="mt-2 text-2xl font-semibold text-foreground tabular-nums">{data?.totalOrders || 0}</div>
            </div>
            <div className="rounded-card border border-line bg-card p-5 shadow-card">
              <div className="text-xs font-medium uppercase tracking-wide text-muted">Avg Order</div>
              <div className="mt-2 text-2xl font-semibold text-foreground tabular-nums">₹{(data?.avgOrderValue || 0).toFixed(2)}</div>
            </div>
          </div>

          <Panel title="Sales by Day">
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
            {!byDayData.length && <p className="mt-2 text-sm text-muted">{t("common.states.noResults", { defaultValue: "Nothing found" })}</p>}
          </Panel>

          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Top Items">
              <ul className="space-y-2 text-sm">
                {(data?.topItems || []).map((it: any, i: number) => (
                  <li key={i} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface/50 px-3 py-2">
                    <span className="text-foreground">{it.name}</span>
                    <span className="text-muted tabular-nums">{it.qty} sold · ₹{it.revenue.toFixed(2)}</span>
                  </li>
                ))}
                {!data?.topItems?.length && <li className="text-sm text-muted">{t("common.states.noResults", { defaultValue: "Nothing found" })}</li>}
              </ul>
            </Panel>
            <Panel title="Payment Breakdown">
              <ul className="space-y-2 text-sm">
                {Object.entries(data?.paymentBreakdown || {}).map(([k, v]: any) => (
                  <li key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface/50 px-3 py-2">
                    <span className="text-foreground">{k}</span>
                    <span className="font-semibold text-primary tabular-nums">₹{v.toFixed(2)}</span>
                  </li>
                ))}
                {!Object.keys(data?.paymentBreakdown || {}).length && <li className="text-sm text-muted">{t("common.states.noResults", { defaultValue: "Nothing found" })}</li>}
              </ul>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
