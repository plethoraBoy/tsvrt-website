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
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownTrigger,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@restaurant-pos/ui";
import {
  Banknote,
  ChevronDown,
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
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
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
  const [confirmClear, setConfirmClear] = useState(false);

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
  const selectedTable = tables.find((table) => table.id === cart.tableId);
  const selectTableLabel = t("pos.cart.selectTable");
  const tableOptionLabel = (table: (typeof tables)[number]) =>
    t("pos.tableOption", {
      number: table.number,
      capacity: table.capacity,
      status: t(`tables.status.${table.status}`, { defaultValue: table.status }),
    });

  const inputClass = cn(
    "control-input",
    largeControls ? "h-12 text-sm" : "h-9 text-xs",
  );
  const labelClass = "field-label flex items-center gap-1.5";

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
    <>
      <aside
        aria-label={t("pos.cart.title")}
      className={cn("card flex min-h-0 flex-col", className)}
    >
      <header className="panel-header shrink-0 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-[var(--radius-md)] bg-accent text-primary">
            <ShoppingBag size={18} aria-hidden />
          </span>
          <h2 className="section-title text-sm">{t("pos.cart.title")}</h2>
        </div>
        <span className="status-badge status-info tabular-nums">{itemCount}</span>
      </header>

      <div className="shrink-0 space-y-3 border-b border-line bg-surface p-3">
        <div>
          <div className={labelClass}>{t("pos.cart.orderType", { defaultValue: "Order type" })}</div>
          <Tabs
            value={cart.orderType}
            onValueChange={(value) => cart.setOrderType(value as OrderType)}
            variant="secondary"
            align="start"
          >
            <TabsList label={t("pos.cart.orderType", { defaultValue: "Order type" })}>
              {ORDER_TYPES.map((type) => (
                <TabsTrigger
                  key={type}
                  value={type}
                  className={cn(
                    "justify-center px-1",
                    largeControls ? "h-12 text-xs" : "h-8 text-caption",
                  )}
                >
                  {t(`pos.orderTypes.${ORDER_TYPE_KEYS[type]}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {cart.orderType === "DINE_IN" && (
          <div>
            <span className={labelClass}>
              <MapPin size={14} aria-hidden /> {t("common.labels.table")}
            </span>
            <Dropdown
              selectionMode="single"
              selectedKeys={new Set(cart.tableId ? [cart.tableId] : [""])}
              onSelectionChange={(keys) => cart.setTableId([...keys][0] || undefined)}
            >
              <DropdownTrigger className={cn(inputClass, "flex w-full items-center justify-between gap-2 text-left")}>
                <span className="min-w-0 truncate">{selectedTable ? tableOptionLabel(selectedTable) : selectTableLabel}</span>
                <ChevronDown size={14} aria-hidden className="shrink-0 text-muted" />
              </DropdownTrigger>
              <DropdownContent label={t("common.labels.table")}>
                <DropdownItem id="" onSelect={() => cart.setTableId(undefined)}>
                  {selectTableLabel}
                </DropdownItem>
                {tables.map((table) => (
                  <DropdownItem key={table.id} id={table.id} onSelect={() => cart.setTableId(table.id)}>
                    {tableOptionLabel(table)}
                  </DropdownItem>
                ))}
              </DropdownContent>
            </Dropdown>
          </div>
        )}

        <div className="relative">
          <span className={labelClass}>
            <CircleUserRound size={14} aria-hidden /> {t("pos.cart.customer")}
          </span>
          <div className="flex items-center overflow-hidden rounded-[var(--radius-md)] border border-line bg-card transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
            <input
              className={cn(
                "min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-muted",
                largeControls ? "h-12 text-sm" : "h-9 text-xs",
              )}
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
                className="btn-ghost size-9 shrink-0 p-0 text-danger hover:bg-danger-bg hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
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
              className="dropdown__popover absolute inset-x-0 top-full z-30 mt-1.5 max-h-56 space-y-0.5"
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
                className={cn(
                  "dropdown__item",
                  !cart.customerId ? "bg-accent text-primary" : "text-muted",
                )}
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
                  className={cn(
                    "dropdown__item justify-between",
                    cart.customerId === customer.id ? "bg-accent text-primary" : "text-foreground",
                  )}
                >
                  <span>{customer.name}</span>
                  {customer.phone && (
                    <small className="text-micro font-medium text-muted tabular-nums">{customer.phone}</small>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {activeDraftLabel && (
          <div className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-primary/30 bg-accent px-3 py-2 text-xs font-semibold text-primary">
            <span>{t("pos.held.active", { defaultValue: "Active draft" })}</span>
            <span className="min-w-0 truncate">{activeDraftLabel}</span>
          </div>
        )}
      </div>

      <div
        className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-background p-3"
        role="region"
        aria-label={t("pos.cart.title")}
        tabIndex={0}
      >
        {cart.lines.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-line bg-card p-6 text-center text-muted">
            <span className="grid size-9 place-items-center rounded-[var(--radius-md)] bg-accent text-primary">
              <ShoppingBag size={18} aria-hidden />
            </span>
            <p className="text-sm font-semibold">{t("pos.cart.empty")}</p>
          </div>
        ) : (
          cart.lines.map((line) => {
            const name = localizedItemName(line, locale);
            return (
              <article
                className="rounded-[var(--radius-md)] border border-line bg-card p-2.5 transition-colors hover:border-primary/40"
                key={line.key}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 title={name} className="truncate text-sm font-semibold">
                      {name}
                    </h3>
                    {line.variantName && (
                      <span className="mt-0.5 block text-caption text-muted">{line.variantName}</span>
                    )}
                    {line.addonNames.length > 0 && (
                      <span className="mt-0.5 block text-caption text-muted">
                        {line.addonNames.join(", ")}
                      </span>
                    )}
                    {line.notes && (
                      <span className="mt-0.5 block text-caption italic text-muted">{line.notes}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn-ghost size-8 shrink-0 p-0 text-danger hover:bg-danger-bg hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                    onClick={() => cart.removeLine(line.key)}
                    aria-label={t("pos.cart.removeLine", {
                      name,
                      defaultValue: "Remove {name}",
                    })}
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <PosStepper
                    value={line.quantity}
                    onChange={(next) => cart.changeQuantity(line.key, next - line.quantity)}
                    largeControls={largeControls}
                  />
                  <strong className="text-sm font-semibold tabular-nums">
                    {formatMinor(lineTotalMinor(line), locale)}
                  </strong>
                </div>
              </article>
            );
          })
        )}
      </div>

      <div className="min-h-0 max-h-[62%] shrink space-y-3 overflow-y-auto border-t border-line bg-card p-3">
        <label className="block">
          <span className={labelClass}>{t("pos.cart.notes")}</span>
          <textarea
            className={cn(inputClass, "h-auto resize-none py-2")}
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
              className="space-y-1.5 rounded-[var(--radius-md)] border border-line bg-surface p-2 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
            >
              <span className="flex items-center gap-1 text-caption font-semibold text-muted">
                <Icon size={14} aria-hidden /> {label}
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                className="w-full bg-transparent text-right text-xs font-semibold tabular-nums text-foreground outline-none"
                value={minorToRupeeInput(cart.charges[key])}
                onChange={(event) => cart.setCharge(key, parseRupeesToMinor(event.target.value))}
                aria-label={label}
              />
            </label>
          ))}
        </div>

        <div className="pos-total-panel space-y-1.5 p-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted">{t("pos.cart.subtotal")}</span>
            <span className="font-semibold tabular-nums">{formatMinor(totals?.subtotalMinor ?? 0, locale)}</span>
          </div>
          {(totals?.discountMinor ?? 0) > 0 && (
            <div className="flex items-center justify-between gap-2 text-xs text-success">
              <span>{t("pos.cart.discount")}</span>
              <span className="font-semibold tabular-nums">−{formatMinor(totals?.discountMinor ?? 0, locale)}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-muted">{t("pos.cart.tax")}</span>
            <span className="font-semibold tabular-nums">{formatMinor(totals?.taxMinor ?? 0, locale)}</span>
          </div>
          {(totals?.serviceChargeMinor ?? 0) > 0 && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted">{t("pos.cart.serviceCharge")}</span>
              <span className="font-semibold tabular-nums">{formatMinor(totals?.serviceChargeMinor ?? 0, locale)}</span>
            </div>
          )}
          {(totals?.deliveryChargeMinor ?? 0) > 0 && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted">{t("pos.cart.deliveryCharge")}</span>
              <span className="font-semibold tabular-nums">{formatMinor(totals?.deliveryChargeMinor ?? 0, locale)}</span>
            </div>
          )}
          <div className="mt-1 flex items-end justify-between gap-2 border-t border-line pt-2.5">
            <span className="text-sm font-semibold">{t("pos.cart.grandTotal")}</span>
            <strong className="metric-value mt-0 text-metric">
              {formatMinor(totals?.totalMinor ?? 0, locale)}
            </strong>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            className={cn(
              "btn-primary w-full justify-between px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
              largeControls ? "h-14 text-base" : "h-12 text-sm",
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
                "btn-secondary flex-1 px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                largeControls ? "h-12 text-sm" : "h-9 text-xs",
              )}
              disabled={cart.lines.length === 0 || placing}
              onClick={onHold}
            >
              {t("pos.cart.hold")}
            </button>
            <button
              type="button"
              className={cn(
                "btn-secondary flex-1 px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                largeControls ? "h-12 text-sm" : "h-9 text-xs",
              )}
              disabled={(cart.lines.length === 0 && !cart.notes) || placing}
              onClick={() => setConfirmClear(true)}
            >
              <RotateCcw size={largeControls ? 18 : 14} aria-hidden /> {t("pos.cart.clear")}
            </button>
          </div>
        </div>
      </div>
      </aside>

      <ConfirmationDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        onConfirm={() => {
          onClear();
          setConfirmClear(false);
        }}
        title={`${t("pos.cart.clear")}?`}
        description={t("pos.cart.title")}
        recordName={activeDraftLabel ?? t("pos.cart.title")}
        recordId={activeDraftLabel ? "active-draft" : "current-cart"}
        module={t("pos.cart.title")}
        level="warning"
        confirmLabel={t("pos.cart.clear")}
        cancelLabel={t("common.actions.cancel")}
        closeLabel={t("common.actions.close")}
      />
    </>
  );
}
