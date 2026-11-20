"use client";

import {
  formatMinor,
  lineTotalMinor,
  localizedItemName,
  minorToRupeeInput,
  parseRupeesToMinor,
  type OrderTotals,
} from "@restaurant-pos/pos-core";
import { ORDER_TYPES, type OrderType } from "@restaurant-pos/types";
import {
  Banknote,
  CircleUserRound,
  ClipboardList,
  MapPin,
  RotateCcw,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import type { FloorRecord } from "@/hooks/usePosData";
import { useCartStore, type ChargeAmountKey, type PosCustomer } from "@/store/cartStore";
import PosStepper from "./PosStepper";

const ORDER_TYPE_KEYS: Record<OrderType, string> = {
  DINE_IN: "dineIn",
  TAKEAWAY: "takeaway",
  PICKUP: "pickup",
  DELIVERY: "delivery",
  COUNTER: "counter",
  ONLINE: "online",
};

export interface PosCartPanelProps {
  locale: string;
  floors: FloorRecord[];
  customers: PosCustomer[];
  totals: OrderTotals | null;
  placing: boolean;
  onPlaceOrder: () => void;
  onHold: () => void;
  onClear: () => void;
  largeControls?: boolean;
  activeDraftLabel?: string;
  className?: string;
}

export default function PosCartPanel({
  locale,
  floors,
  customers,
  totals,
  placing,
  onPlaceOrder,
  onHold,
  onClear,
  largeControls = false,
  activeDraftLabel,
  className,
}: PosCartPanelProps) {
  const t = useTranslations();
  const cart = useCartStore();
  const [customerSearch, setCustomerSearch] = useState("");
  const [showCustomers, setShowCustomers] = useState(false);

  const tables = useMemo(() => floors.flatMap((floor) => floor.tables ?? []), [floors]);
  const filteredCustomers = useMemo(() => {
    const query = customerSearch.trim().toLowerCase();
    if (!query) return customers.slice(0, 6);
    return customers
      .filter((customer) =>
        `${customer.name} ${customer.phone ?? ""}`.toLowerCase().includes(query),
      )
      .slice(0, 6);
  }, [customers, customerSearch]);

  const itemCount = cart.lines.reduce((sum, line) => sum + line.quantity, 0);
  const inputClass = cn(
    "w-full rounded-xl border border-line bg-card px-3 text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10",
    largeControls ? "min-h-14 py-3 text-base" : "py-2.5 text-xs",
  );
  const labelClass = "mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-muted";

  const chargeFields: Array<{
    key: ChargeAmountKey;
    label: string;
    icon: typeof Banknote;
  }> = [
    { key: "orderDiscountMinor", label: t("pos.cart.discount"), icon: Banknote },
    { key: "serviceChargeMinor", label: t("pos.cart.serviceCharge"), icon: ClipboardList },
    { key: "deliveryChargeMinor", label: t("pos.cart.deliveryCharge"), icon: Truck },
  ];

  return (
    <aside
      aria-label={t("pos.cart.title")}
      className={cn(
        "min-w-0 flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-card",
        className,
      )}
    >
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-gradient-to-br from-card to-surface px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <ShoppingBag size={largeControls ? 22 : 18} aria-hidden />
          </span>
          <h2 className="text-base font-extrabold tracking-tight">{t("pos.cart.title")}</h2>
        </div>
        <span className="grid min-w-8 place-items-center rounded-xl bg-primary px-2 py-1 text-xs font-extrabold tabular-nums text-primary-contrast shadow-card">
          {itemCount}
        </span>
      </header>

      <div className="shrink-0 space-y-3 border-b border-line bg-surface/60 p-4">
        <div>
          <div className={labelClass}>
            {t("pos.cart.orderType", { defaultValue: "Order type" })}
          </div>
          <div
            className="grid grid-cols-5 gap-1.5"
            role="tablist"
            aria-label={t("pos.cart.orderType", { defaultValue: "Order type" })}
          >
            {ORDER_TYPES.map((type) => {
              const active = cart.orderType === type;
              return (
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  key={type}
                  className={cn(
                    "rounded-xl border font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20",
                    largeControls ? "min-h-14 px-1 text-xs" : "px-1 py-2 text-[11px]",
                    active
                      ? "border-transparent bg-primary text-primary-contrast shadow-card"
                      : "border-line bg-card text-muted hover:border-primary/40 hover:text-foreground",
                  )}
                  onClick={() => cart.setOrderType(type)}
                >
                  {t(`pos.orderTypes.${ORDER_TYPE_KEYS[type]}`)}
                </button>
              );
            })}
          </div>
        </div>

        {cart.orderType === "DINE_IN" && (
          <label className="block">
            <span className={labelClass}>
              <MapPin size={12} aria-hidden /> {t("common.labels.table")}
            </span>
            <select
              className={inputClass}
              value={cart.tableId ?? ""}
              onChange={(event) => cart.setTableId(event.target.value || undefined)}
            >
              <option value="">{t("pos.cart.selectTable")}</option>
              {tables.map((table) => (
                <option key={table.id} value={table.id}>
                  {t("pos.tableOption", {
                    number: table.number,
                    capacity: table.capacity,
                    status: t(`tables.status.${table.status}`, { defaultValue: table.status }),
                  })}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="relative">
          <span className={labelClass}>
            <CircleUserRound size={12} aria-hidden /> {t("pos.cart.customer")}
          </span>
          <div className="flex items-center overflow-hidden rounded-xl border border-line bg-card transition focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
            <input
              className={cn("min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-muted", largeControls ? "min-h-14 text-base" : "py-2.5 text-xs")}
              value={showCustomers ? customerSearch : (cart.customerName ?? "")}
              onFocus={() => setShowCustomers(true)}
              onChange={(event) => {
                setCustomerSearch(event.target.value);
                setShowCustomers(true);
              }}
              placeholder={t("pos.cart.searchCustomer")}
              aria-label={t("pos.cart.searchCustomer")}
            />
            {cart.customerId && (
              <button
                type="button"
                className="grid size-10 shrink-0 place-items-center text-muted transition hover:text-danger focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                onClick={() => {
                  cart.setCustomer(undefined);
                  setCustomerSearch("");
                }}
                aria-label={t("pos.cart.noCustomer")}
              >
                <X size={16} aria-hidden />
              </button>
            )}
          </div>
          {showCustomers && (
            <div
              className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-56 space-y-0.5 overflow-y-auto rounded-2xl border border-line bg-card p-1.5 shadow-lift"
              role="listbox"
            >
              <button
                type="button"
                role="option"
                aria-selected={!cart.customerId}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  cart.setCustomer(undefined);
                  setCustomerSearch("");
                  setShowCustomers(false);
                }}
                className="flex w-full rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-muted transition hover:bg-primary/10 hover:text-primary"
              >
                {t("pos.cart.noCustomer")}
              </button>
              {filteredCustomers.map((customer) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={cart.customerId === customer.id}
                  key={customer.id}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    cart.setCustomer(customer);
                    setCustomerSearch(customer.name);
                    setShowCustomers(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-foreground transition hover:bg-primary/10 hover:text-primary"
                >
                  <span>{customer.name}</span>
                  {customer.phone && <small className="text-[10px] font-medium text-muted">{customer.phone}</small>}
                </button>
              ))}
            </div>
          )}
        </div>

        {activeDraftLabel && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-bold text-primary">
            <span>{t("pos.held.active", { defaultValue: "Active draft" })}</span>
            <span className="min-w-0 truncate">{activeDraftLabel}</span>
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-background p-4">
        {cart.lines.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-card p-6 text-center text-muted">
            <span className="rounded-2xl bg-primary/10 p-3 text-primary">
              <ShoppingBag size={26} aria-hidden />
            </span>
            <p className="text-sm font-semibold">{t("pos.cart.empty")}</p>
          </div>
        ) : (
          cart.lines.map((line) => {
            const name = localizedItemName(line, locale);
            return (
              <article
                className="rounded-2xl border border-line bg-card p-3 shadow-sm transition hover:border-primary/30"
                key={line.key}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 title={name} className="truncate text-sm font-bold">
                      {name}
                    </h3>
                    {line.variantName && (
                      <span className="mt-0.5 block text-[11px] text-muted">{line.variantName}</span>
                    )}
                    {line.addonNames.length > 0 && (
                      <span className="mt-0.5 block text-[11px] text-muted">
                        {line.addonNames.join(", ")}
                      </span>
                    )}
                    {line.notes && (
                      <span className="mt-0.5 block text-[11px] italic text-muted">{line.notes}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-terracotta transition hover:bg-terracotta/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-terracotta/20"
                    onClick={() => cart.removeLine(line.key)}
                    aria-label={t("pos.cart.removeLine", {
                      name,
                      defaultValue: "Remove {name}",
                    })}
                  >
                    <Trash2 size={largeControls ? 18 : 15} aria-hidden />
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <PosStepper
                    value={line.quantity}
                    onChange={(next) => cart.changeQuantity(line.key, next - line.quantity)}
                    largeControls={largeControls}
                  />
                  <strong className="text-sm font-extrabold tabular-nums">
                    {formatMinor(lineTotalMinor(line), locale)}
                  </strong>
                </div>
              </article>
            );
          })
        )}
      </div>

      <div className="max-h-[62%] shrink-0 space-y-3 overflow-y-auto border-t border-line bg-card p-4">
        <label className="block">
          <span className={labelClass}>{t("pos.cart.notes")}</span>
          <textarea
            className={cn(inputClass, "resize-none")}
            value={cart.notes}
            maxLength={1000}
            onChange={(event) => cart.setNotes(event.target.value)}
            placeholder={t("pos.cart.specialInstructions")}
            aria-label={t("pos.cart.notes")}
            rows={2}
          />
        </label>

        <div className="grid grid-cols-3 gap-1.5">
          {chargeFields.map(({ key, label, icon: Icon }) => (
            <label
              key={key}
              className="space-y-1.5 rounded-xl border border-line bg-surface p-2 transition focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10"
            >
              <span className="flex items-center gap-1 text-[10px] font-bold text-muted">
                <Icon size={12} aria-hidden /> {label}
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                className="w-full bg-transparent text-right text-xs font-bold tabular-nums text-foreground outline-none"
                value={minorToRupeeInput(cart.charges[key])}
                onChange={(event) => cart.setCharge(key, parseRupeesToMinor(event.target.value))}
                aria-label={label}
              />
            </label>
          ))}
        </div>

        <div className="space-y-2 rounded-2xl bg-[linear-gradient(140deg,#14362b,#214f3f_55%,#7d4a35)] p-4 text-ivory shadow-card">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-ivory/65">{t("pos.cart.subtotal")}</span>
            <span className="font-bold tabular-nums">{formatMinor(totals?.subtotalMinor ?? 0, locale)}</span>
          </div>
          {(totals?.discountMinor ?? 0) > 0 && (
            <div className="flex items-center justify-between gap-2 text-xs text-[#a7f3d0]">
              <span>{t("pos.cart.discount")}</span>
              <span className="font-bold tabular-nums">−{formatMinor(totals?.discountMinor ?? 0, locale)}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-ivory/65">{t("pos.cart.tax")}</span>
            <span className="font-bold tabular-nums">{formatMinor(totals?.taxMinor ?? 0, locale)}</span>
          </div>
          {(totals?.serviceChargeMinor ?? 0) > 0 && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-ivory/65">{t("pos.cart.serviceCharge")}</span>
              <span className="font-bold tabular-nums">{formatMinor(totals?.serviceChargeMinor ?? 0, locale)}</span>
            </div>
          )}
          {(totals?.deliveryChargeMinor ?? 0) > 0 && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-ivory/65">{t("pos.cart.deliveryCharge")}</span>
              <span className="font-bold tabular-nums">{formatMinor(totals?.deliveryChargeMinor ?? 0, locale)}</span>
            </div>
          )}
          <div className="mt-1 flex items-center justify-between gap-2 border-t border-ivory/15 pt-3">
            <span className="text-sm font-bold">{t("pos.cart.grandTotal")}</span>
            <strong className="text-xl font-extrabold tracking-tight tabular-nums text-[#a7f3d0]">
              {formatMinor(totals?.totalMinor ?? 0, locale)}
            </strong>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            className={cn(
              "inline-flex w-full items-center justify-between rounded-2xl bg-primary px-5 font-bold text-primary-contrast shadow-lift transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 disabled:pointer-events-none disabled:opacity-50",
              largeControls ? "min-h-16 text-base" : "min-h-12 text-sm",
            )}
            disabled={cart.lines.length === 0 || placing}
            onClick={onPlaceOrder}
          >
            {placing ? t("common.states.loading") : t("pos.cart.placeOrder")}
            {!placing && totals && <span className="tabular-nums">{formatMinor(totals.totalMinor, locale)}</span>}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 font-bold text-muted transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:pointer-events-none disabled:opacity-50",
                largeControls ? "min-h-14 text-sm" : "py-2.5 text-xs",
              )}
              disabled={cart.lines.length === 0 || placing}
              onClick={onHold}
            >
              {t("pos.cart.hold")}
            </button>
            <button
              type="button"
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 font-bold text-muted transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:pointer-events-none disabled:opacity-50",
                largeControls ? "min-h-14 text-sm" : "py-2.5 text-xs",
              )}
              disabled={(cart.lines.length === 0 && !cart.notes) || placing}
              onClick={onClear}
            >
              <RotateCcw size={largeControls ? 18 : 14} aria-hidden /> {t("pos.cart.clear")}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
