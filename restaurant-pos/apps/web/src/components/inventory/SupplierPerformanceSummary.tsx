"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useMoney } from "@/lib/format";
import { summarizeSupplierPerformance } from "@/lib/inventory/supplierSummary";
import type { PurchaseOrderRecord, SupplierRecord } from "@/lib/inventory/types";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/PageStates";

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

  if (loading) return <LoadingState label={t("common.states.loading")} />;
  if (error) return <ErrorState label={t("common.states.error")} />;

  return (
    <section className="panel">
      <div className="panel-header">
        <h2 className="section-title">{t("inventory.supplierPerformance.title")}</h2>
      </div>
      <div className="panel-body">
        {summaries.length === 0 ? (
          <EmptyState label={t("common.states.empty")} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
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
                    <td className="font-medium">
                      {summary.supplierName ?? t("inventory.supplierPerformance.unknownSupplier")}
                    </td>
                    <td className="tabular-nums">{summary.orderCount}</td>
                    <td className="tabular-nums">{summary.lineCount}</td>
                    <td className="tabular-nums">
                      {summary.totalValue === undefined
                        ? t("inventory.supplierPerformance.valueUnavailable")
                        : money(summary.totalValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
