"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import api from "@/lib/api";
import { useMoney } from "@/lib/format";
import { buildReportQuery, defaultReportRange, previousReportRange } from "@/lib/reports/filters";
import {
  buildReportExportRequest,
  REPORT_EXPORT_FORMAT_LABEL_KEYS,
  REPORT_EXPORT_FORMATS,
  REPORT_EXPORT_TYPE_LABEL_KEYS,
  REPORT_EXPORT_TYPES,
  isReportExportType,
  type ReportExportFormat,
  type ReportExportType,
} from "@/lib/reports/exports";
import { compareSalesReports, formatComparisonDelta } from "@/lib/reports/summary";
import { ErrorState, LoadingState } from "@/components/common/PageStates";
import type {
  BranchOption,
  CategoryOption,
  InventoryReportRow,
  PagedEnvelope,
  ReportFilterState,
  SalesOrderRecord,
  SalesReport,
  StaffReportRow,
} from "@/lib/reports/types";
import { useAuthStore } from "@/store/authStore";

const PAGE_SIZES = [10, 25, 50];

const statAccents = ["bg-primary", "bg-gold", "bg-accent", "bg-warning", "bg-info", "bg-success"];

export default function ReportsPage() {
  const t = useTranslations();
  const money = useMoney();
  const user = useAuthStore((state) => state.user);
  const userBranchId = user?.branchId;
  const [filters, setFilters] = useState<ReportFilterState>(() => ({
    ...defaultReportRange(7),
    branchId: userBranchId ?? "",
    categoryId: "",
  }));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [exportType, setExportType] = useState<ReportExportType>("sales");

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

  const sales = useQuery({
    queryKey: ["reports", "sales", filterParams],
    queryFn: async () => (await api.get<SalesReport>("/reports/sales", { params: filterParams })).data,
  });
  const previousSales = useQuery({
    queryKey: ["reports", "sales", previousParams],
    queryFn: async () => (await api.get<SalesReport>("/reports/sales", { params: previousParams })).data,
  });
  const pagedSales = useQuery({
    queryKey: ["reports", "sales-paged", filterParams, page, pageSize],
    queryFn: async () =>
      (await api.get<PagedEnvelope<SalesOrderRecord>>("/reports/sales/paged", {
        params: { ...filterParams, page, pageSize },
      })).data,
  });
  const inventory = useQuery({
    queryKey: ["reports", "inventory", filterParams],
    queryFn: async () => (await api.get<InventoryReportRow[]>("/reports/inventory", { params: filterParams })).data,
  });
  const staff = useQuery({
    queryKey: ["reports", "staff", filterParams],
    queryFn: async () => (await api.get<StaffReportRow[]>("/reports/staff", { params: filterParams })).data,
  });

  const byDayData = Object.entries(sales.data?.byDay ?? {}).map(([date, value]) => ({
    date,
    sales: Number(value),
  }));
  const comparison = compareSalesReports(sales.data, previousSales.data);
  const lowStockCount = (inventory.data ?? []).filter(
    (row) => Number(row.quantity) <= Number(row.ingredient.minStock)
  ).length;

  const comparisonItems = [
    { label: t("reports.comparison.sales"), metric: comparison.sales, asMoney: true },
    { label: t("reports.comparison.orders"), metric: comparison.orders, asMoney: false },
    { label: t("reports.comparison.averageOrder"), metric: comparison.averageOrder, asMoney: true },
  ];

  const downloadReport = async (type: ReportExportType, format: ReportExportFormat) => {
    const request = buildReportExportRequest(type, format, filters);
    const response = await api.get<Blob>(request.path, {
      params: request.params,
      responseType: "blob",
    });
    const url = URL.createObjectURL(response.data);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = request.filename;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <div className="flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-end lg:justify-between">
        <h1 className="page-title">{t("reports.title")}</h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary text-xs sm:text-sm" onClick={() => void downloadReport("sales", "csv")}>
            {t("reports.actions.exportCsv")}
          </button>
          <button type="button" className="btn-secondary text-xs sm:text-sm" onClick={() => void downloadReport("inventory", "csv")}>
            {t("reports.actions.exportInventoryCsv")}
          </button>
          <button type="button" className="btn-secondary text-xs sm:text-sm" onClick={() => void downloadReport("staff", "csv")}>
            {t("reports.actions.exportStaffCsv")}
          </button>
        </div>
      </div>

      <div className="card flex flex-wrap items-end gap-3 p-4">
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
          {t("reports.fields.reportType")}
          <select
            className="control-input"
            value={exportType}
            onChange={(event) => {
              const value = event.target.value;
              if (isReportExportType(value)) setExportType(value);
            }}
          >
            {REPORT_EXPORT_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(REPORT_EXPORT_TYPE_LABEL_KEYS[type])}
              </option>
            ))}
          </select>
        </label>
        {REPORT_EXPORT_FORMATS.filter((format) => format !== "csv").map((format) => (
          <button
            key={format}
            type="button"
            className="btn-secondary text-xs sm:text-sm"
            onClick={() => void downloadReport(exportType, format)}
          >
            {t(REPORT_EXPORT_FORMAT_LABEL_KEYS[format])}
          </button>
        ))}
      </div>

      <div className="card grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
          {t("reports.fields.from")}
          <input
            type="date"
            className="control-input tabular-nums"
            value={filters.from}
            onChange={(event) => {
              setFilters({ ...filters, from: event.target.value });
              setPage(1);
            }}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
          {t("reports.fields.to")}
          <input
            type="date"
            className="control-input tabular-nums"
            value={filters.to}
            onChange={(event) => {
              setFilters({ ...filters, to: event.target.value });
              setPage(1);
            }}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
          {t("reports.fields.branch")}
          <select
            className="control-input"
            value={filters.branchId}
            onChange={(event) => {
              setFilters({ ...filters, branchId: event.target.value });
              setPage(1);
            }}
          >
            <option value="">{t("common.labels.allBranches")}</option>
            {branchOptions.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-muted">
          {t("reports.fields.category")}
          <select
            className="control-input"
            value={filters.categoryId}
            onChange={(event) => {
              setFilters({ ...filters, categoryId: event.target.value });
              setPage(1);
            }}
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

      {sales.isLoading || pagedSales.isLoading ? (
        <LoadingState label={t("common.states.loading")} />
      ) : null}
      {sales.isError || pagedSales.isError ? (
        <ErrorState label={t("common.states.error")} />
      ) : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {[
          { label: t("reports.cards.grossSales"), value: money(Number(sales.data?.totalSales ?? 0)) },
          { label: t("reports.cards.orders"), value: String(sales.data?.totalOrders ?? 0) },
          { label: t("reports.cards.averageOrder"), value: money(Number(sales.data?.avgOrderValue ?? 0)) },
          { label: t("reports.cards.lowStock"), value: String(lowStockCount) },
          { label: t("reports.cards.staffMembers"), value: String(staff.data?.length ?? 0) },
          { label: t("reports.cards.inventoryItems"), value: String(inventory.data?.length ?? 0) },
        ].map((card, index) => (
          <div key={card.label} className="stat-card relative overflow-hidden p-4">
            <span className={`absolute inset-x-0 top-0 h-1 ${statAccents[index] ?? "bg-primary"}`} aria-hidden="true" />
            <div className="text-xs text-muted">{card.label}</div>
            <div className="mt-1 text-xl font-bold tabular-nums">{card.value}</div>
          </div>
        ))}
      </div>

      <section className="card p-4">
        <h2 className="section-title">{t("reports.comparison.title")}</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {comparisonItems.map((item) => (
            <div key={item.label} className="rounded-xl border border-line bg-surface/50 p-3">
              <div className="text-xs text-muted">{item.label}</div>
              <div className="mt-1 text-lg font-semibold tabular-nums">
                {item.asMoney ? money(item.metric.current) : item.metric.current}
              </div>
              <div className="mt-1 text-xs text-muted tabular-nums">
                {t("reports.comparison.previous")}:{" "}
                {item.asMoney ? money(item.metric.previous) : item.metric.previous}
              </div>
              <div className={`mt-1 text-sm font-semibold tabular-nums ${
                item.metric.delta === null
                  ? "text-muted"
                  : item.metric.delta < 0
                    ? "text-danger"
                    : "text-success"
              }`}>
                {item.metric.delta === null
                  ? t("reports.labels.noComparison")
                  : formatComparisonDelta(item.metric.delta)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-4">
        <h2 className="section-title">{t("reports.sections.salesByDay")}</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={byDayData}>
            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
            <YAxis />
            <Tooltip />
            <Bar dataKey="sales" fill="var(--primary)" />
          </BarChart>
        </ResponsiveContainer>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="section-title">{t("reports.sections.topItems")}</h2>
          <ul className="divide-y divide-line text-sm">
            {(sales.data?.topItems ?? []).map((item) => (
              <li key={`${item.name}-${item.revenue}`} className="flex justify-between gap-2 py-2">
                <span>{item.name}</span>
                <span className="shrink-0 font-medium text-primary tabular-nums">
                  {item.qty} {t("reports.labels.sold")} | {money(item.revenue)}
                </span>
              </li>
            ))}
            {!sales.data?.topItems?.length && <li className="py-2 text-sm text-muted">{t("common.states.empty")}</li>}
          </ul>
        </section>
        <section className="card p-4">
          <h2 className="section-title">{t("reports.sections.paymentBreakdown")}</h2>
          <ul className="divide-y divide-line text-sm">
            {Object.entries(sales.data?.paymentBreakdown ?? {}).map(([method, value]) => (
              <li key={method} className="flex justify-between gap-2 py-2">
                <span>{t(`orders.methods.${method}`)}</span>
                <span className="font-medium tabular-nums">{money(Number(value))}</span>
              </li>
            ))}
            {!Object.keys(sales.data?.paymentBreakdown ?? {}).length && (
              <li className="py-2 text-sm text-muted">{t("common.states.empty")}</li>
            )}
          </ul>
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <h2 className="section-title mb-0">{t("reports.sections.records")}</h2>
          <label className="flex items-center gap-2 text-xs font-medium text-muted">
            {t("reports.fields.pageSize")}
            <select
              className="control-input tabular-nums"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="overflow-x-auto border-t border-line">
          <table className="table">
            <thead className="bg-surface/60">
              <tr>
                <th>{t("common.labels.date")}</th>
                <th>{t("common.labels.orderNumber")}</th>
                <th>{t("common.labels.branch")}</th>
                <th>{t("reports.labels.items")}</th>
                <th className="text-right">{t("common.labels.total")}</th>
              </tr>
            </thead>
            <tbody>
              {(pagedSales.data?.data ?? []).map((order) => (
                <tr key={order.id} className="transition hover:bg-surface/60 motion-reduce:transition-none">
                  <td className="tabular-nums">{new Date(order.createdAt).toLocaleString()}</td>
                  <td className="tabular-nums">{order.orderNumber}</td>
                  <td>{order.branch?.name ?? t("dashboard.none")}</td>
                  <td>
                    {order.items.length === 0
                      ? t("dashboard.none")
                      : order.items
                          .map((item) => `${item.menuItem?.nameTa || item.menuItem?.name || ""} × ${item.quantity}`)
                          .join(", ")}
                  </td>
                  <td className="text-right font-medium tabular-nums">{money(Number(order.total))}</td>
                </tr>
              ))}
              {!pagedSales.data?.data?.length && (
                <tr>
                  <td colSpan={5} className="text-muted">
                    {t("common.states.empty")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface/40 px-4 py-3 text-xs text-muted tabular-nums">
          <button
            type="button"
            className="btn-secondary text-xs"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            {t("common.actions.back")}
          </button>
          <span>
            {t("reports.labels.page")} {pagedSales.data?.page ?? page} {t("reports.labels.of")}{" "}
            {pagedSales.data?.totalPages ?? 1} · {pagedSales.data?.total ?? 0} {t("reports.labels.records")}
          </span>
          <button
            type="button"
            className="btn-secondary text-xs"
            disabled={page >= (pagedSales.data?.totalPages ?? 1)}
            onClick={() => setPage((current) => current + 1)}
          >
            {t("common.actions.next")}
          </button>
        </div>
      </section>
    </div>
  );
}
