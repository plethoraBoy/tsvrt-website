"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  buildStockAlerts,
  STOCK_FILTERS,
  type StockFilter,
  type StockLevel,
} from "@/lib/inventory/lowStock";
import type { IngredientRecord, InventoryRecord } from "@/lib/inventory/types";

interface LowStockAlertsProps {
  ingredients: readonly IngredientRecord[];
  inventory: readonly InventoryRecord[];
  loading?: boolean;
  error?: boolean;
}

const CARD_STATE_CLASS: Record<StockLevel, string> = {
  out: "border-l-4 border-red-500",
  low: "border-l-4 border-amber-500",
  ok: "border-l-4 border-emerald-500",
};

const BADGE_STATE_CLASS: Record<StockLevel, string> = {
  out: "border-red-500 text-red-700",
  low: "border-amber-500 text-amber-700",
  ok: "border-emerald-500 text-emerald-700",
};

export default function LowStockAlerts({
  ingredients,
  inventory,
  loading = false,
  error = false,
}: LowStockAlertsProps) {
  const t = useTranslations();
  const [filter, setFilter] = useState<StockFilter>("all");
  const alerts = useMemo(
    () => buildStockAlerts(ingredients, inventory, filter),
    [ingredients, inventory, filter],
  );

  if (loading) return <div className="muted text-sm">{t("common.states.loading")}</div>;
  if (error) return <div className="text-sm">{t("common.states.error")}</div>;

  return (
    <section className="space-y-3">
      <h2 className="section-title">{t("inventory.alerts.lowStock")}</h2>

      <div className="flex flex-wrap gap-2">
        {STOCK_FILTERS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`chip ${filter === value ? "chip-active" : ""}`}
          >
            {t(`inventory.stockAlerts.filters.${value}`)}
          </button>
        ))}
      </div>

      {alerts.length === 0 && (
        <div className="muted text-sm">
          {t(filter === "all" ? "common.states.empty" : "common.states.noResults")}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {alerts.map((alert) => (
          <div
            key={alert.ingredientId}
            className={`card space-y-1 p-4 ${CARD_STATE_CLASS[alert.level]}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-medium">{alert.name}</div>
              <span className={`status-badge ${BADGE_STATE_CLASS[alert.level]}`}>
                {t(`inventory.stockAlerts.levels.${alert.level}`)}
              </span>
            </div>
            <div className="text-sm">
              {t("inventory.fields.stock", { quantity: alert.quantity, unit: alert.unit })}
            </div>
            <div className="muted text-xs">
              {t("common.labels.minStock")}: {alert.minStock}
            </div>
            {!alert.hasInventoryRecord && (
              <div className="muted text-xs">{t("inventory.stockAlerts.noStockRecord")}</div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
