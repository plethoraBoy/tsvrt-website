"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  BadgeIndianRupee,
  ChefHat,
  CircleCheck,
  CircleX,
  ClipboardList,
  Package,
  ReceiptText,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import api from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  getStationKey,
  getStatusKey,
  isActiveTicket,
  parseKitchenTickets,
  sortTicketsForKitchen,
} from "@/lib/kitchen/tickets";
import { Link } from "@/i18n/navigation";
import { useMoney, useTime } from "@/lib/format";
import { buildReportQuery, defaultReportRange, previousReportRange } from "@/lib/reports/filters";
import { compareSalesReports, formatComparisonDelta } from "@/lib/reports/summary";
import type {
  BranchOption,
  CategoryOption,
  DashboardReport,
  ReportFilterState,
  SalesReport,
} from "@/lib/reports/types";
import { useAuthStore } from "@/store/authStore";

export default function DashboardPage() {
  const t = useTranslations();
  const money = useMoney();
  const formatTime = useTime();
  const user = useAuthStore((state) => state.user);
  const userBranchId = user?.branchId;
  const [filters, setFilters] = useState<ReportFilterState>(() => ({
    ...defaultReportRange(1),
    branchId: userBranchId ?? "",
    categoryId: "",
  }));

  const filterParams = useMemo(() => buildReportQuery(filters), [filters]);
  const previousFilters = useMemo<ReportFilterState>(
    () => ({ ...filters, ...previousReportRange(filters.from, filters.to) }),
    [filters]
  );
  const previousParams = useMemo(() => buildReportQuery(previousFilters), [previousFilters]);

  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: async () => (await api.get<BranchOption[]>("/branches")).data,
  });
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get<CategoryOption[]>("/categories")).data,
  });
  const branchOptions = useMemo<BranchOption[]>(() => {
    const list = branches.data ?? [];
    if (!userBranchId || list.some((branch) => branch.id === userBranchId)) return list;
    return [{ id: userBranchId, name: user?.branchName ?? userBranchId }, ...list];
  }, [branches.data, user?.branchName, userBranchId]);

  const dashboard = useQuery({
    queryKey: ["dashboard", filterParams],
    queryFn: async () => (await api.get<DashboardReport>("/reports/dashboard", { params: filterParams })).data,
  });
  const sales = useQuery({
    queryKey: ["reports", "sales", filterParams],
    queryFn: async () => (await api.get<SalesReport>("/reports/sales", { params: filterParams })).data,
  });
  const previousSales = useQuery({
    queryKey: ["reports", "sales", previousParams],
    queryFn: async () => (await api.get<SalesReport>("/reports/sales", { params: previousParams })).data,
  });

  // Kitchen Order Tickets (KOT) are created per station when an order is placed.
  const kitchenTickets = useQuery({
    queryKey: ["kitchen", "dashboard", filters.branchId],
    queryFn: async () =>
      parseKitchenTickets(
        (
          await api.get("/kitchen/tickets", {
            params: { branchId: filters.branchId || undefined },
          })
        ).data,
      ),
    refetchInterval: 15_000,
  });
  const activeTickets = useMemo(
    () => sortTicketsForKitchen((kitchenTickets.data ?? []).filter(isActiveTicket)),
    [kitchenTickets.data],
  );

  const cards: Array<{
    label: string;
    value: string | number;
    icon: LucideIcon;
    featured?: boolean;
  }> = [
    {
      label: t("dashboard.cards.grossSales"),
      value: money(dashboard.data?.totalSales ?? 0),
      icon: BadgeIndianRupee,
      featured: true,
    },
    { label: t("dashboard.cards.orders"), value: dashboard.data?.totalOrders ?? 0, icon: ClipboardList },
    { label: t("dashboard.cards.averageOrder"), value: money(dashboard.data?.avgOrderValue ?? 0), icon: ReceiptText },
    { label: t("dashboard.cards.pending"), value: dashboard.data?.pending ?? 0, icon: ClipboardList },
    { label: t("dashboard.cards.completed"), value: dashboard.data?.completed ?? 0, icon: CircleCheck },
    { label: t("dashboard.cards.cancelled"), value: dashboard.data?.cancelled ?? 0, icon: CircleX },
  ];

  const comparison = compareSalesReports(sales.data, previousSales.data);
  const comparisonItems = [
    { label: t("reports.comparison.sales"), metric: comparison.sales, asMoney: true },
    { label: t("reports.comparison.orders"), metric: comparison.orders, asMoney: false },
    { label: t("reports.comparison.averageOrder"), metric: comparison.averageOrder, asMoney: true },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">
            <span className="size-1.5 rounded-full bg-success" /> Live operations
          </div>
          <h1 className="page-title">{t("dashboard.title")}</h1>
          <p className="muted text-sm">{t("dashboard.subtitle")}</p>
        </div>
        <div className="rounded-2xl border border-line bg-card px-4 py-2 text-xs font-semibold text-muted shadow-card">
          {filters.from} → {filters.to}
        </div>
      </div>

      <div className="card flex flex-wrap items-end gap-3 p-4">
        <label className="flex flex-col gap-1.5 text-xs font-bold text-muted">
          {t("reports.fields.from")}
          <input
            type="date"
            className="control-input"
            value={filters.from}
            onChange={(event) => setFilters({ ...filters, from: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-bold text-muted">
          {t("reports.fields.to")}
          <input
            type="date"
            className="control-input"
            value={filters.to}
            onChange={(event) => setFilters({ ...filters, to: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-bold text-muted">
          {t("reports.fields.branch")}
          <select
            className="control-input"
            value={filters.branchId}
            onChange={(event) => setFilters({ ...filters, branchId: event.target.value })}
          >
            <option value="">{t("common.labels.allBranches")}</option>
            {branchOptions.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-bold text-muted">
          {t("reports.fields.category")}
          <select
            className="control-input"
            value={filters.categoryId}
            onChange={(event) => setFilters({ ...filters, categoryId: event.target.value })}
          >
            <option value="">{t("reports.fields.allCategories")}</option>
            {(categories.data ?? []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.nameTa || category.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <AnimatePresence mode="popLayout">
        {dashboard.isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl border border-line bg-card p-4 text-sm text-muted shadow-card"
          >
            {t("common.states.loading")}
          </motion.div>
        )}
        {dashboard.isError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm font-semibold text-danger"
          >
            {t("common.states.error")}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((card, index) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.035, type: "spring", stiffness: 220, damping: 24 }}
              className={cn(
                "relative overflow-hidden rounded-2xl border border-line bg-card p-5 shadow-card",
                card.featured && "col-span-2 bg-gradient-to-br from-primary to-forest-deep text-ivory",
              )}
            >
              {card.featured && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full border border-ivory/15"
                />
              )}
              <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={cn("truncate text-xs font-semibold", card.featured ? "text-ivory/70" : "text-muted")}>
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums">{card.value}</p>
                </div>
                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl",
                    card.featured ? "bg-ivory/15 text-ivory" : "bg-primary/10 text-primary",
                  )}
                >
                  <Icon size={19} aria-hidden />
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold tracking-tight">{t("reports.comparison.title")}</h2>
            <span className="status-badge">vs. previous period</span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {comparisonItems.map((item) => {
              const down = item.metric.delta !== null && item.metric.delta < 0;
              return (
                <div key={item.label} className="rounded-2xl border border-line bg-surface/60 p-4">
                  <div className="text-xs font-semibold text-muted">{item.label}</div>
                  <div className="mt-2 text-xl font-extrabold tabular-nums">
                    {item.asMoney ? money(item.metric.current) : item.metric.current}
                  </div>
                  <div className="mt-1 text-[11px] text-muted">
                    {t("reports.comparison.previous")}: {item.asMoney ? money(item.metric.previous) : item.metric.previous}
                  </div>
                  <div className={cn("mt-2 inline-flex items-center gap-1 text-xs font-bold", down ? "text-danger" : "text-success")}>
                    {down ? <TrendingDown size={13} /> : <TrendingUp size={13} />}
                    {item.metric.delta === null
                      ? t("reports.labels.noComparison")
                      : formatComparisonDelta(item.metric.delta)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold tracking-tight">{t("dashboard.sections.lowStock")}</h2>
            <span className="grid size-9 place-items-center rounded-xl bg-warning/10 text-warning">
              <Package size={18} aria-hidden />
            </span>
          </div>
          <ul className="space-y-2 text-sm">
            {(dashboard.data?.lowStock ?? []).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 rounded-xl bg-surface/70 px-3 py-2">
                <span className="truncate font-semibold">{item.ingredient?.nameTa || item.ingredient?.name || ""}</span>
                <span className="shrink-0 font-extrabold tabular-nums text-danger">
                  {String(item.quantity)} {item.ingredient?.unit ?? ""}
                </span>
              </li>
            ))}
            {!dashboard.data?.lowStock?.length && <li className="muted rounded-xl bg-surface/70 px-3 py-4 text-center">{t("dashboard.none")}</li>}
          </ul>
        </div>
      </div>

      <div className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <ChefHat size={19} aria-hidden />
            </span>
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-terracotta">
                KOT · {t("kitchen.filters.summary", { count: activeTickets.length })}
              </div>
              <h2 className="text-base font-extrabold tracking-tight">{t("kitchen.title")}</h2>
            </div>
          </div>
          <Link
            href="/kitchen"
            className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-muted transition hover:border-primary hover:text-primary"
          >
            {t("kitchen.title")}
            <ArrowUpRight size={14} aria-hidden />
          </Link>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {activeTickets.slice(0, 4).map((ticket) => {
            const status = getStatusKey(ticket);
            const station = getStationKey(ticket.station);
            return (
              <Link
                key={ticket.id}
                href="/kitchen"
                className="group rounded-2xl border border-line bg-surface/60 p-4 transition hover:-translate-y-px hover:border-primary/40 hover:bg-card hover:shadow-card"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold tabular-nums">
                      {t("kitchen.labels.order", {
                        number: ticket.order?.orderNumber ?? ticket.orderId,
                      })}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                      {t(`kitchen.stations.${station}`)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide",
                      status === "ready"
                        ? "bg-success/15 text-success"
                        : "bg-primary/10 text-primary",
                    )}
                  >
                    {t(`kitchen.status.${status}`)}
                  </span>
                </div>
                <div className="mt-3 space-y-1 border-t border-line pt-3 text-xs text-muted">
                  {(ticket.order?.items ?? []).slice(0, 3).map((item) => (
                    <p key={item.id} className="truncate">
                      <span className="font-extrabold tabular-nums text-foreground">{item.quantity}×</span>{" "}
                      {item.menuItem?.name ?? t("common.labels.items")}
                    </p>
                  ))}
                  {(ticket.order?.items?.length ?? 0) > 3 && (
                    <p className="text-[11px]">+{(ticket.order?.items?.length ?? 0) - 3}</p>
                  )}
                </div>
              </Link>
            );
          })}
          {activeTickets.length === 0 && (
            <p className="muted col-span-full rounded-2xl border border-dashed border-line bg-surface/40 px-4 py-6 text-center text-sm">
              {t("kitchen.empty")}
            </p>
          )}
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-4 text-base font-extrabold tracking-tight">{t("dashboard.sections.topProducts")}</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dashboard.data?.bestSellers ?? []}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="qty" fill="var(--color-gold)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-line p-5">
          <h2 className="text-base font-extrabold tracking-tight">{t("dashboard.sections.transactions")}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead className="bg-surface/60">
              <tr>
                <th>{t("dashboard.table.orderNumber")}</th>
                <th>{t("dashboard.table.table")}</th>
                <th>{t("dashboard.table.total")}</th>
                <th>{t("dashboard.table.status")}</th>
                <th>{t("dashboard.table.time")}</th>
              </tr>
            </thead>
            <tbody>
              {(dashboard.data?.recent ?? []).map((order) => (
                <tr key={order.id} className="transition hover:bg-surface/60">
                  <td className="font-bold">{order.orderNumber}</td>
                  <td>{order.table?.number ?? t("dashboard.none")}</td>
                  <td className="font-bold tabular-nums">{money(Number(order.total))}</td>
                  <td>
                    <span className="status-badge">{t(`orders.statuses.${order.status}`)}</span>
                  </td>
                  <td className="text-muted">{formatTime(order.createdAt)}</td>
                </tr>
              ))}
              {!dashboard.data?.recent?.length && (
                <tr>
                  <td colSpan={5} className="muted py-8 text-center">
                    {t("dashboard.empty")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
