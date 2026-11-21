"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ChevronDown, Download } from "lucide-react";
import {
  Badge,
  Button,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
  Field,
  Input,
} from "@restaurant-pos/ui";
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
    <div className="mx-auto w-full max-w-[var(--layout-content-max-width)] space-y-5">
      <div className="page-header">
        <h1 className="page-title">{t("reports.title")}</h1>
        <div className="toolbar">
          <Button type="button" className="text-xs sm:text-sm" onClick={() => void downloadReport("sales", "csv")}>
            <Download size={14} aria-hidden="true" /> {t("reports.actions.exportCsv")}
          </Button>
          <Button type="button" variant="outline" className="text-xs sm:text-sm" onClick={() => void downloadReport("inventory", "csv")}>
            <Download size={14} aria-hidden="true" /> {t("reports.actions.exportInventoryCsv")}
          </Button>
          <Button type="button" variant="outline" className="text-xs sm:text-sm" onClick={() => void downloadReport("staff", "csv")}>
            <Download size={14} aria-hidden="true" /> {t("reports.actions.exportStaffCsv")}
          </Button>
        </div>
      </div>

      <section className="card p-4">
        <div className="toolbar">
          <div className="min-w-48 flex-1 sm:max-w-64">
            <span className="field-label">{t("reports.fields.reportType")}</span>
            <Dropdown
              selectionMode="single"
              selectedKeys={new Set([exportType])}
              onSelectionChange={(keys) => {
                const value = [...keys][0];
                if (value && isReportExportType(value)) setExportType(value);
              }}
            >
              <DropdownTrigger className="control-input flex w-full items-center justify-between gap-2 text-left">
                <span className="min-w-0 truncate">{t(REPORT_EXPORT_TYPE_LABEL_KEYS[exportType])}</span>
                <ChevronDown size={14} aria-hidden className="shrink-0 text-muted" />
              </DropdownTrigger>
              <DropdownContent label={t("reports.fields.reportType")}>
                {REPORT_EXPORT_TYPES.map((type) => (
                  <DropdownItem key={type} id={type}>
                    {t(REPORT_EXPORT_TYPE_LABEL_KEYS[type])}
                  </DropdownItem>
                ))}
              </DropdownContent>
            </Dropdown>
          </div>
          {REPORT_EXPORT_FORMATS.filter((format) => format !== "csv").map((format) => (
            <Button
              key={format}
              type="button"
              variant="outline"
              className="text-xs sm:text-sm"
              onClick={() => void downloadReport(exportType, format)}
            >
              <Download size={14} aria-hidden="true" /> {t(REPORT_EXPORT_FORMAT_LABEL_KEYS[format])}
            </Button>
          ))}
        </div>
      </section>

      <section className="card grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
        <Field label={t("reports.fields.from")} htmlFor="reports-from">
          <Input
            id="reports-from"
            type="date"
            className="tabular-nums"
            value={filters.from}
            onChange={(event) => {
              setFilters({ ...filters, from: event.target.value });
              setPage(1);
            }}
          />
        </Field>
        <Field label={t("reports.fields.to")} htmlFor="reports-to">
          <Input
            id="reports-to"
            type="date"
            className="tabular-nums"
            value={filters.to}
            onChange={(event) => {
              setFilters({ ...filters, to: event.target.value });
              setPage(1);
            }}
          />
        </Field>
        <Field label={t("reports.fields.branch")} htmlFor="reports-branch">
          <select
            id="reports-branch"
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
        </Field>
        <Field label={t("reports.fields.category")} htmlFor="reports-category">
          <select
            id="reports-category"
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
        </Field>
      </section>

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
        ].map((card) => (
          <div key={card.label} className="stat-card">
            <div className="eyebrow">{card.label}</div>
            <div className="metric-value">{card.value}</div>
          </div>
        ))}
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2 className="section-title">{t("reports.comparison.title")}</h2>
        </div>
        <div className="panel-body grid gap-3 md:grid-cols-3">
          {comparisonItems.map((item) => (
            <div key={item.label} className="rounded-[var(--radius-md)] border border-line bg-surface p-3">
              <div className="eyebrow">{item.label}</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                {item.asMoney ? money(item.metric.current) : item.metric.current}
              </div>
              <div className="field-help mt-1 tabular-nums">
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

      <section className="panel">
        <div className="panel-header">
          <h2 className="section-title">{t("reports.sections.salesByDay")}</h2>
        </div>
        <div className="panel-body">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={byDayData}>
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="sales" fill="var(--primary)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel">
          <div className="panel-header">
            <h2 className="section-title">{t("reports.sections.topItems")}</h2>
          </div>
          <div className="panel-body">
            <ul className="divide-y divide-line text-sm">
              {(sales.data?.topItems ?? []).map((item) => (
                <li key={`${item.name}-${item.revenue}`} className="flex items-center justify-between gap-2 py-2">
                  <span className="truncate text-foreground">{item.name}</span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-primary">
                    {item.qty} {t("reports.labels.sold")} | {money(item.revenue)}
                  </span>
                </li>
              ))}
              {!sales.data?.topItems?.length && <li className="py-2 text-sm text-muted">{t("common.states.empty")}</li>}
            </ul>
          </div>
        </section>
        <section className="panel">
          <div className="panel-header">
            <h2 className="section-title">{t("reports.sections.paymentBreakdown")}</h2>
          </div>
          <div className="panel-body">
            <ul className="divide-y divide-line text-sm">
              {Object.entries(sales.data?.paymentBreakdown ?? {}).map(([method, value]) => (
                <li key={method} className="flex items-center justify-between gap-2 py-2">
                  <span className="text-foreground">{t(`orders.methods.${method}`)}</span>
                  <Badge tone="info" className="tabular-nums">{money(Number(value))}</Badge>
                </li>
              ))}
              {!Object.keys(sales.data?.paymentBreakdown ?? {}).length && (
                <li className="py-2 text-sm text-muted">{t("common.states.empty")}</li>
              )}
            </ul>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2 className="section-title">{t("reports.sections.records")}</h2>
          <label className="flex items-center gap-2 text-xs font-medium text-muted">
            {t("reports.fields.pageSize")}
            <select
              className="table-input h-9 w-16 tabular-nums"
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
        <div className="table-wrap border-t border-line">
          <table className="table">
            <thead>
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
                <tr key={order.id}>
                  <td className="tabular-nums">{new Date(order.createdAt).toLocaleString()}</td>
                  <td className="tabular-nums">{order.orderNumber}</td>
                  <td>{order.branch?.name ?? t("dashboard.none")}</td>
                  <td className="max-w-xs truncate">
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
        <div className="toolbar justify-between border-t border-line bg-surface px-4 py-3 text-xs text-muted tabular-nums">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            {t("common.actions.back")}
          </Button>
          <span>
            {t("reports.labels.page")} {pagedSales.data?.page ?? page} {t("reports.labels.of")}{" "}
            {pagedSales.data?.totalPages ?? 1} · {pagedSales.data?.total ?? 0} {t("reports.labels.records")}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= (pagedSales.data?.totalPages ?? 1)}
            onClick={() => setPage((current) => current + 1)}
          >
            {t("common.actions.next")}
          </Button>
        </div>
      </section>
    </div>
  );
}
