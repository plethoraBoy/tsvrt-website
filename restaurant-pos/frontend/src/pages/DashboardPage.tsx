import { useQuery } from "@tanstack/react-query";
import api from "../lib/api";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../store/authStore";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { DataState, PageHeader, Panel } from "../components/ui/PageStates";

export default function DashboardPage() {
  const { t } = useTranslation();
  const branchId = useAuthStore((s) => s.user?.branchId);
  const {
    data,
    isPending,
    isError,
    refetch,
  } = useQuery({ queryKey: ["dashboard", branchId], queryFn: async () => (await api.get("/reports/dashboard", { params: { branchId } })).data });

  const cards = [
    { label: t("dashboard.totalSales"), value: `₹${(data?.totalSales || 0).toFixed(2)}` },
    { label: t("dashboard.totalOrders"), value: data?.totalOrders || 0 },
    { label: t("dashboard.avgOrder"), value: `₹${(data?.avgOrderValue || 0).toFixed(2)}` },
    { label: t("dashboard.pending"), value: data?.pending || 0 },
    { label: t("dashboard.completed"), value: data?.completed || 0 },
    { label: t("dashboard.cancelled"), value: data?.cancelled || 0 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("dashboard.title")} description={t("app.tagline", { defaultValue: "Fast, reliable counter service" })} />

      {(isPending || isError) && (
        <DataState
          loading={isPending}
          error={isError}
          loadingLabel={t("common.states.loading", { defaultValue: "Loading…" })}
          errorLabel={t("dashboard.loadError", { defaultValue: "Could not load the dashboard" })}
          retryLabel={t("common.actions.confirm", { defaultValue: "Try again" })}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !isError && (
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
            <Panel title={t("dashboard.bestSellers")} description={t("dashboard.recentTransactions", { defaultValue: "Sales performance" })}>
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
              {!data?.bestSellers?.length && <p className="mt-2 text-sm text-muted">{t("common.states.noResults", { defaultValue: "Nothing found" })}</p>}
            </Panel>

            <Panel title={t("dashboard.lowStock")} description={t("dashboard.lowStock", { defaultValue: "Ingredients to reorder" })}>
              <ul className="space-y-2 text-sm">
                {(data?.lowStock || []).map((i: any) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface/50 px-3 py-2">
                    <span className="text-foreground">{i.ingredient?.name}</span>
                    <span className="font-semibold text-danger tabular-nums">
                      {i.quantity} {i.ingredient?.unit}
                    </span>
                  </li>
                ))}
                {!data?.lowStock?.length && <li className="text-sm text-muted">{t("common.states.noResults", { defaultValue: "Nothing found" })}</li>}
              </ul>
            </Panel>
          </div>

          <Panel title={t("dashboard.recentTransactions")} bodyClassName="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-semibold uppercase tracking-wide text-muted">
                    <th className="px-5 py-3">Order #</th>
                    <th className="px-5 py-3">Table</th>
                    <th className="px-5 py-3">Total</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.recent || []).map((o: any) => (
                    <tr key={o.id} className="border-b border-line last:border-0 hover:bg-surface/50">
                      <td className="px-5 py-3 font-medium text-foreground tabular-nums">{o.orderNumber}</td>
                      <td className="px-5 py-3 text-muted">{o.table?.number || "-"}</td>
                      <td className="px-5 py-3 font-semibold text-foreground tabular-nums">₹{o.total.toFixed(2)}</td>
                      <td className="px-5 py-3">
                        <span className="status-badge">{o.status}</span>
                      </td>
                      <td className="px-5 py-3 text-muted tabular-nums">{new Date(o.createdAt).toLocaleTimeString()}</td>
                    </tr>
                  ))}
                  {!data?.recent?.length && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-sm text-muted">
                        {t("common.states.noResults", { defaultValue: "Nothing found" })}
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
