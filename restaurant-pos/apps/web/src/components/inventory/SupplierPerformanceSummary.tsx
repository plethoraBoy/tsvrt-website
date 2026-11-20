"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useMoney } from "@/lib/format";
import { summarizeSupplierPerformance } from "@/lib/inventory/supplierSummary";
import type { PurchaseOrderRecord, SupplierRecord } from "@/lib/inventory/types";

interface SupplierPerformanceSummaryProps {
  orders: readonly PurchaseOrderRecord[];
  suppliers: readonly SupplierRecord[];
  loading?: boolean;
  error?: boolean;
}

export default function SupplierPerformanceSummary({
  orders,
  suppliers,
  loading = false,
  error = false,
}: SupplierPerformanceSummaryProps) {
  const t = useTranslations();
  const money = useMoney();
  const summaries = useMemo(
    () => summarizeSupplierPerformance(orders, suppliers),
    [orders, suppliers],
  );

  if (loading) return <div className="muted text-sm">{t("common.states.loading")}</div>;
  if (error) return <div className="text-sm">{t("common.states.error")}</div>;

  return (
    <section className="card overflow-x-auto p-4">
      <h2 className="section-title">{t("inventory.supplierPerformance.title")}</h2>

      {summaries.length === 0 ? (
        <div className="muted text-sm">{t("common.states.empty")}</div>
      ) : (
        <table className="table">
          <thead className="muted text-xs">
            <tr>
              <th>{t("inventory.supplierPerformance.supplier")}</th>
              <th>{t("inventory.supplierPerformance.orders")}</th>
              <th>{t("inventory.supplierPerformance.lines")}</th>
              <th>{t("inventory.supplierPerformance.totalValue")}</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((summary) => (
              <tr key={summary.supplierId}>
                <td className="py-2 font-medium">
                  {summary.supplierName ?? t("inventory.supplierPerformance.unknownSupplier")}
                </td>
                <td>{summary.orderCount}</td>
                <td>{summary.lineCount}</td>
                <td>
                  {summary.totalValue === undefined
                    ? t("inventory.supplierPerformance.valueUnavailable")
                    : money(summary.totalValue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
