import { useQuery } from "@tanstack/react-query";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../store/authStore";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { DataState, PageHeader, Panel } from "../components/ui/PageStates";
import { useFormatters } from "../lib/format";
import { localizeEnum } from "../lib/localizeEnum";

export default function DashboardPage() {
  const { t } = useTranslation();
  const { currency, number, dateTime } = useFormatters();
  const branchId = useAuthStore((s) => s.user?.branchId);
  const {
    data,
    isPending,
    error,
    refetch,
  } = useQuery({ queryKey: ["dashboard", branchId], queryFn: async () => (await api.get("/reports/dashboard", { params: { branchId } })).data });

  const cards = [
    { label: t("reports.cards.grossSales"), value: currency(data?.totalSales || 0) },
    { label: t("dashboard.cards.orders"), value: number(data?.totalOrders || 0) },
    { label: t("dashboard.cards.averageOrder"), value: currency(data?.avgOrderValue || 0) },
    { label: t("dashboard.cards.pending"), value: number(data?.pending || 0) },
    { label: t("dashboard.cards.completed"), value: number(data?.completed || 0) },
    { label: t("dashboard.cards.cancelled"), value: number(data?.cancelled || 0) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("dashboard.title")} description={t("app.tagline")} />

      {(isPending || error) && (
        <DataState
          loading={isPending}
          error={error}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !error && (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            {cards.map((c) => (
              <div key={c.label} className="rounded-card border border-line bg-card p-5 shadow-card">
                <div className="text-xs font-medium uppercase tracking-wide text-muted">{c.label}</div>
                <div className="mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums">{c.value}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Panel title={t("dashboard.sections.topProducts")} description={t("dashboard.sections.salesTrend")}>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.bestSellers?.map((b: any) => ({ name: b.name, qty: b.qty })) || []}>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: "var(--surface)" }} />
                    <Bar dataKey="qty" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {!data?.bestSellers?.length && <p className="mt-2 text-sm text-muted">{t("common.states.noResults")}</p>}
            </Panel>

            <Panel title={t("dashboard.sections.lowStock")} description={t("inventory.alerts.lowStock")}>
              <ul className="space-y-2 text-sm">
                {(data?.lowStock || []).map((i: any) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface/50 px-3 py-2">
                    <span className="text-foreground">{i.ingredient?.name}</span>
                    <span className="font-semibold text-danger tabular-nums">
                      {t("inventory.fields.stock", { quantity: number(i.quantity), unit: i.ingredient?.unit ?? "" })}
                    </span>
                  </li>
                ))}
                {!data?.lowStock?.length && <li className="text-sm text-muted">{t("common.states.noResults")}</li>}
              </ul>
            </Panel>
          </div>

          <Panel title={t("dashboard.sections.transactions")} bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-muted">
                    <th className="px-5 py-3">{t("dashboard.table.orderNumber")}</th>
                    <th className="px-5 py-3">{t("dashboard.table.table")}</th>
                    <th className="px-5 py-3">{t("dashboard.table.total")}</th>
                    <th className="px-5 py-3">{t("dashboard.table.status")}</th>
                    <th className="px-5 py-3">{t("dashboard.table.time")}</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.recent || []).map((o: any) => (
                    <tr key={o.id} className="border-b border-line last:border-0 hover:bg-surface/50">
                      <td className="px-5 py-3 font-medium text-foreground tabular-nums">{o.orderNumber}</td>
                      <td className="px-5 py-3 text-muted">{o.table?.number || "-"}</td>
                      <td className="px-5 py-3 font-semibold text-foreground tabular-nums">{currency(o.total)}</td>
                      <td className="px-5 py-3">
                        <span className="status-badge">{localizeEnum(t, "orders.statuses", o.status)}</span>
                      </td>
                      <td className="px-5 py-3 text-muted tabular-nums">{dateTime(o.createdAt, { timeStyle: "short" })}</td>
                    </tr>
                  ))}
                  {!data?.recent?.length && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-sm text-muted">
                        {t("common.states.noResults")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
