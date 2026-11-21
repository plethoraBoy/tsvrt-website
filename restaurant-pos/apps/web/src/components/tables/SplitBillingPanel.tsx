"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useMoney } from "@/lib/format";
import { majorToMinor, splitByPercentages, splitEvenly, validateCustomAmounts } from "@/lib/tables/split-allocation";
import type {
  CreateSplitsPayload,
  OrderSummary,
  PaymentMethod,
  SplitMode,
  SplitPlan,
  SettleSplitPayload,
} from "@/lib/tables/types";
import { createSplitsPayloadSchema, settleSplitPayloadSchema } from "@/lib/tables/validation";

const MODES: readonly SplitMode[] = ["EQUAL", "PERCENTAGE", "CUSTOM"];
const PAYMENT_METHODS: readonly PaymentMethod[] = ["CASH", "UPI", "QR", "CARD", "ONLINE", "BANK_TRANSFER"];
const METHOD_I18N_KEYS: Record<PaymentMethod, string> = {
  CASH: "cash",
  UPI: "upi",
  QR: "qr",
  CARD: "card",
  ONLINE: "online",
  BANK_TRANSFER: "bankTransfer",
};

function valueAtIndex(values: readonly string[], index: number, fallback: string): string {
  return values[index] ?? fallback;
}

function withValueAtIndex(values: readonly string[], index: number, value: string): string[] {
  const next = [...values];
  next[index] = value;
  return next;
}

export interface SplitBillingPanelProps {
  orders: readonly OrderSummary[];
  selectedOrderId: string;
  plan: SplitPlan | null;
  busy: boolean;
  onSelectOrder: (orderId: string) => void;
  onCreate: (orderId: string, payload: CreateSplitsPayload) => void;
  onSettle: (orderId: string, splitId: string, payload: SettleSplitPayload) => void;
}

export function SplitBillingPanel({
  orders,
  selectedOrderId,
  plan,
  busy,
  onSelectOrder,
  onCreate,
  onSettle,
}: SplitBillingPanelProps) {
  const t = useTranslations();
  const money = useMoney();
  const [mode, setMode] = useState<SplitMode>("EQUAL");
  const [count, setCount] = useState(2);
  const [percentages, setPercentages] = useState<string[]>([]);
  const [amounts, setAmounts] = useState<string[]>([]);
  const [methods, setMethods] = useState<Record<string, PaymentMethod>>({});
  const [error, setError] = useState("");

  const selectedOrder = orders.find((order) => order.id === selectedOrderId);
  const totalMinor = plan?.totalMinor ?? Math.round(Number(selectedOrder?.total ?? 0) * 100);

  const defaultPercentage = String(Number((100 / count).toFixed(2)));
  const defaultAmount = totalMinor > 0 ? (totalMinor / 100 / count).toFixed(2) : "";
  const percentageValues = Array.from(
    { length: count },
    (_, index) => valueAtIndex(percentages, index, defaultPercentage)
  );
  const amountValues = Array.from(
    { length: count },
    (_, index) => valueAtIndex(amounts, index, defaultAmount)
  );

  const preview = mode === "EQUAL"
    ? splitEvenly(totalMinor, count)
    : mode === "PERCENTAGE"
      ? splitByPercentages(totalMinor, percentageValues.map((value) => Number(value)))
      : amountValues.map((value) => majorToMinor(value));

  const buildPayload = (): CreateSplitsPayload => ({
    mode,
    splits: Array.from({ length: count }, (_, index) => {
      if (mode === "PERCENTAGE") return { percentage: Number(percentageValues[index] ?? 0) };
      if (mode === "CUSTOM") return { amountMinor: majorToMinor(amountValues[index] ?? "") };
      return {};
    }),
  });

  const handleCreate = () => {
    setError("");
    if (!selectedOrderId) {
      setError(t("tables.validation.selectionRequired"));
      return;
    }
    const payload = buildPayload();
    if (!createSplitsPayloadSchema.safeParse(payload).success) {
      setError(t("tables.split.invalidInput"));
      return;
    }
    if (mode === "CUSTOM" && !validateCustomAmounts(
      totalMinor,
      payload.splits.map((split) => split.amountMinor ?? 0)
    )) {
      setError(t("tables.split.invalidTotal"));
      return;
    }
    onCreate(selectedOrderId, payload);
  };

  const handleSettle = (splitId: string) => {
    setError("");
    const payload: SettleSplitPayload = { method: methods[splitId] ?? "CASH" };
    if (!settleSplitPayloadSchema.safeParse(payload).success) {
      setError(t("tables.split.invalidInput"));
      return;
    }
    onSettle(selectedOrderId, splitId, payload);
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="section-title">{t("tables.actions.split")}</h2>
      </div>
      <div className="panel-body space-y-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="space-y-0">
            <span className="field-label">{t("common.labels.orderNumber")}</span>
            <select
              className="control-input w-full"
              value={selectedOrderId}
              onChange={(event) => onSelectOrder(event.target.value)}
            >
              <option value="">{t("common.actions.select")}</option>
              {orders.map((order) => (
                <option key={order.id} value={order.id}>
                  {order.orderNumber}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-0">
            <span className="field-label">{t("tables.split.modeLabel")}</span>
            <select
              className="control-input w-full"
              value={mode}
              onChange={(event) => setMode(event.target.value as SplitMode)}
            >
              {MODES.map((option) => (
                <option key={option} value={option}>
                  {t(`tables.split.mode.${option.toLowerCase()}`)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-0">
          <span className="field-label">{t("tables.split.count")}</span>
          <input
            type="number"
            min={2}
            max={20}
            className="control-input w-24 tabular-nums"
            value={count}
            onChange={(event) => setCount(Math.min(20, Math.max(2, Number(event.target.value) || 2)))}
          />
        </label>

        {mode === "PERCENTAGE" ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {percentageValues.map((value, index) => (
              <label key={index} className="space-y-0">
                <span className="field-label">{t("tables.split.item", { index: index + 1 })} — {t("tables.split.percentage")}</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  className="control-input w-full tabular-nums"
                  value={value}
                  onChange={(event) => setPercentages((previous) => withValueAtIndex(previous, index, event.target.value))}
                />
              </label>
            ))}
          </div>
        ) : null}

        {mode === "CUSTOM" ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {amountValues.map((value, index) => (
              <label key={index} className="space-y-0">
                <span className="field-label">{t("tables.split.item", { index: index + 1 })} — {t("common.labels.amount")}</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="control-input w-full tabular-nums"
                  value={value}
                  onChange={(event) => setAmounts((previous) => withValueAtIndex(previous, index, event.target.value))}
                />
              </label>
            ))}
          </div>
        ) : null}

        <div className="space-y-1 rounded-[var(--radius-md)] border border-line bg-surface p-3 text-sm">
          <div className="eyebrow">{t("tables.split.preview")}</div>
          {preview.map((amountMinor, index) => (
            <div key={index} className="flex justify-between gap-2">
              <span>{t("tables.split.item", { index: index + 1 })}</span>
              <span className="tabular-nums">{money(amountMinor / 100)}</span>
            </div>
          ))}
          <div className="flex justify-between gap-2 border-t border-line pt-1 font-semibold">
            <span>{t("common.labels.total")}</span>
            <span className="tabular-nums">{money(totalMinor / 100)}</span>
          </div>
        </div>

        <button type="button" className="btn-primary" disabled={busy || !selectedOrderId} onClick={handleCreate}>
          {t("tables.split.create")}
        </button>

        {plan ? (
          <div className="space-y-2 border-t border-line pt-3">
            <h3 className="eyebrow">{t("tables.split.created")}</h3>
            {plan.splits.map((split, index) => (
              <div key={split.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-line bg-card p-2 text-sm">
                <div>
                  <div className="font-semibold">{split.label ?? t("tables.split.item", { index: index + 1 })}</div>
                  <div className="muted text-xs tabular-nums">
                    {money(split.amountMinor / 100)}
                    {split.settled ? ` · ${t("tables.split.settled")}` : ""}
                  </div>
                </div>
                {split.settled ? null : (
                  <div className="flex items-center gap-2">
                    <select
                      className="control-input text-xs"
                      aria-label={t("common.labels.method")}
                      value={methods[split.id] ?? "CASH"}
                      onChange={(event) => setMethods((previous) => ({
                        ...previous,
                        [split.id]: event.target.value as PaymentMethod,
                      }))}
                    >
                      {PAYMENT_METHODS.map((method) => (
                        <option key={method} value={method}>
                          {t(`billing.methods.${METHOD_I18N_KEYS[method]}`)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={busy}
                      onClick={() => handleSettle(split.id)}
                    >
                      {t("tables.split.settle")}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="muted text-sm">{t("tables.split.noSplits")}</p>
        )}

        {error ? (
          <p role="alert" className="rounded-[var(--radius-md)] border border-line bg-surface px-3 py-2 text-xs font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export default SplitBillingPanel;
