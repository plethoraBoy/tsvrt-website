import {
  EMPTY_CHARGES,
  addLine as addCartLine,
  cartLineKey,
  changeQuantity as changeLineQuantity,
  removeLine as removeCartLine,
  type PosCartLine,
  type PosCharges,
} from "@restaurant-pos/pos-core";
import type { OrderType, TaxRule } from "@restaurant-pos/types";
import { create } from "zustand";

const STORAGE_KEY = "pos_cart_v2";

export const DEFAULT_TAX_RULE: TaxRule = {
  cgstRate: 9,
  sgstRate: 9,
  igstRate: 18,
  mode: "EXCLUSIVE",
  interState: false,
};

export interface PosCustomer {
  id: string;
  name: string;
  phone?: string | null;
}

/** The part of the cart that is written to localStorage and held/resumed. */
export interface PersistedCart {
  lines: PosCartLine[];
  notes: string;
  orderType: OrderType;
  tableId?: string;
  customerId?: string;
  customerName?: string;
  charges: PosCharges;
}

export type ChargeAmountKey = "orderDiscountMinor" | "serviceChargeMinor" | "deliveryChargeMinor";

interface CartState extends PersistedCart {
  taxRule: TaxRule;
  held: PersistedCart | null;
  addLine: (line: PosCartLine) => void;
  changeQuantity: (key: string, delta: number) => void;
  removeLine: (key: string) => void;
  clear: () => void;
  setNotes: (notes: string) => void;
  setOrderType: (orderType: OrderType) => void;
  setTableId: (tableId?: string) => void;
  setCustomer: (customer?: PosCustomer) => void;
  setCharges: (charges: PosCharges) => void;
  setCharge: (key: ChargeAmountKey, minor: number) => void;
  setTaxRule: (rule: TaxRule) => void;
  hold: () => boolean;
  resume: () => boolean;
}

const ORDER_TYPE_VALUES = ["DINE_IN", "TAKEAWAY", "PICKUP", "DELIVERY", "COUNTER"] as const;

function emptyCart(): PersistedCart {
  return { lines: [], notes: "", orderType: "DINE_IN", charges: { ...EMPTY_CHARGES } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toMinorSafe(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? Math.floor(numeric) : 0;
}

function toRate(value: unknown, fallback: number): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.min(100, numeric)) : fallback;
}

function sanitizeTaxRule(value: unknown): TaxRule {
  if (!isRecord(value)) return { ...DEFAULT_TAX_RULE };
  return {
    cgstRate: toRate(value.cgstRate, DEFAULT_TAX_RULE.cgstRate),
    sgstRate: toRate(value.sgstRate, DEFAULT_TAX_RULE.sgstRate),
    igstRate: toRate(value.igstRate, DEFAULT_TAX_RULE.igstRate),
    mode: value.mode === "INCLUSIVE" ? "INCLUSIVE" : "EXCLUSIVE",
    interState: value.interState === true,
  };
}

function sanitizeOrderType(value: unknown): OrderType {
  return typeof value === "string" && (ORDER_TYPE_VALUES as readonly string[]).includes(value)
    ? (value as OrderType)
    : "DINE_IN";
}

function sanitizeCharges(value: unknown): PosCharges {
  if (!isRecord(value)) return { ...EMPTY_CHARGES };
  return {
    orderDiscountMinor: toMinorSafe(value.orderDiscountMinor),
    serviceChargeMinor: toMinorSafe(value.serviceChargeMinor),
    serviceChargeTaxable: value.serviceChargeTaxable === true,
    deliveryChargeMinor: toMinorSafe(value.deliveryChargeMinor),
  };
}

function sanitizeLines(value: unknown): PosCartLine[] {
  if (!Array.isArray(value)) return [];
  const lines: PosCartLine[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) continue;
    if (typeof raw.menuItemId !== "string" || typeof raw.name !== "string") continue;
    const quantity = Number(raw.quantity);
    if (!Number.isFinite(quantity) || quantity < 1) continue;
    const addonIds = Array.isArray(raw.addonIds)
      ? raw.addonIds.filter((id): id is string => typeof id === "string")
      : [];
    const addonNames = Array.isArray(raw.addonNames)
      ? raw.addonNames.filter((name): name is string => typeof name === "string")
      : [];
    const variantId = typeof raw.variantId === "string" ? raw.variantId : undefined;
    lines.push({
      key: cartLineKey(raw.menuItemId, variantId, addonIds),
      menuItemId: raw.menuItemId,
      name: raw.name,
      nameTa: typeof raw.nameTa === "string" ? raw.nameTa : undefined,
      variantId,
      variantName: typeof raw.variantName === "string" ? raw.variantName : undefined,
      addonIds,
      addonNames,
      unitPriceMinor: toMinorSafe(raw.unitPriceMinor),
      addonTotalMinor: toMinorSafe(raw.addonTotalMinor),
      discountMinor: raw.discountMinor === undefined ? undefined : toMinorSafe(raw.discountMinor),
      quantity: Math.floor(quantity),
      taxRule: sanitizeTaxRule(raw.taxRule),
      isVeg: raw.isVeg !== false,
      notes: typeof raw.notes === "string" ? raw.notes : undefined,
    });
  }
  return lines;
}

function sanitizeSnapshot(value: unknown): PersistedCart {
  const source = isRecord(value) ? value : {};
  return {
    lines: sanitizeLines(source.lines),
    notes: typeof source.notes === "string" ? source.notes : "",
    orderType: sanitizeOrderType(source.orderType),
    tableId: typeof source.tableId === "string" ? source.tableId : undefined,
    customerId: typeof source.customerId === "string" ? source.customerId : undefined,
    customerName: typeof source.customerName === "string" ? source.customerName : undefined,
    charges: sanitizeCharges(source.charges),
  };
}

function readPersisted(): { active: PersistedCart; held: PersistedCart | null } {
  const fallback = { active: emptyCart(), held: null };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return fallback;
    const heldCandidate = sanitizeSnapshot(parsed.held);
    return {
      active: sanitizeSnapshot(parsed),
      held: heldCandidate.lines.length > 0 ? heldCandidate : null,
    };
  } catch {
    return fallback;
  }
}

function writePersisted(state: CartState): void {
  if (typeof window === "undefined") return;
  const snapshot = {
    lines: state.lines,
    notes: state.notes,
    orderType: state.orderType,
    tableId: state.tableId,
    customerId: state.customerId,
    customerName: state.customerName,
    charges: state.charges,
    held: state.held,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Storage can be unavailable (private browsing); the cart still works in memory.
  }
}

const initial = readPersisted();

export const useCartStore = create<CartState>((set, get) => {
  const commit = (patch: Partial<CartState>) => {
    set(patch);
    writePersisted(get());
  };

  return {
    ...initial.active,
    held: initial.held,
    taxRule: { ...DEFAULT_TAX_RULE },

    addLine: (line) => commit({ lines: addCartLine(get().lines, line) }),
    changeQuantity: (key, delta) => commit({ lines: changeLineQuantity(get().lines, key, delta) }),
    removeLine: (key) => commit({ lines: removeCartLine(get().lines, key) }),
    clear: () => commit(emptyCart()),

    setNotes: (notes) => commit({ notes }),
    setOrderType: (orderType) =>
      commit({ orderType, tableId: orderType === "DINE_IN" ? get().tableId : undefined }),
    setTableId: (tableId) => commit({ tableId }),
    setCustomer: (customer) =>
      commit({ customerId: customer?.id, customerName: customer?.name }),
    setCharges: (charges) => commit({ charges: { ...EMPTY_CHARGES, ...charges } }),
    setCharge: (key, minor) =>
      commit({ charges: { ...get().charges, [key]: Math.max(0, Math.floor(minor) || 0) } }),
    setTaxRule: (taxRule) => set({ taxRule }),

    hold: () => {
      const state = get();
      if (state.lines.length === 0) return false;
      const snapshot: PersistedCart = {
        lines: state.lines,
        notes: state.notes,
        orderType: state.orderType,
        tableId: state.tableId,
        customerId: state.customerId,
        customerName: state.customerName,
        charges: state.charges,
      };
      commit({ ...emptyCart(), held: snapshot });
      return true;
    },
    resume: () => {
      const held = get().held;
      if (!held || held.lines.length === 0) return false;
      commit({ ...held, held: null });
      return true;
    },
  };
});
