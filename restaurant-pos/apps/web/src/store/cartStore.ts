import {
  EMPTY_CHARGES,
  addLine as addCartLine,
  changeQuantity as changeLineQuantity,
  removeLine as removeCartLine,
  type PosCartLine,
  type PosCharges,
} from "@restaurant-pos/pos-core";
import type { OrderType, TaxRule } from "@restaurant-pos/types";
import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";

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

export interface PosCartSnapshot {
  lines: PosCartLine[];
  notes: string;
  orderType: OrderType;
  tableId?: string;
  customerId?: string;
  customerName?: string;
  charges: PosCharges;
  /** Stable across retries so a committed order is never submitted twice. */
  idempotencyKey?: string;
}

export type ChargeAmountKey = "orderDiscountMinor" | "serviceChargeMinor" | "deliveryChargeMinor";

interface PersistedCart extends PosCartSnapshot {
  held: PosCartSnapshot | null;
}

interface CartState extends PersistedCart {
  taxRule: TaxRule;
  hydrated: boolean;
  hydrate: () => void;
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
  setIdempotencyKey: (key?: string) => void;
  hold: () => boolean;
  resume: () => boolean;
  /** Full wipe: cart draft, held draft, charges and persisted snapshot. */
  reset: () => void;
}

/** Multi-field selector hook; keeps components off whole-store subscriptions. */
export function useCartSelector<T>(selector: (state: CartState) => T): T {
  return useCartStore(useShallow(selector));
}

/** The full cart view used by POS components, without a whole-store subscription. */
export const selectCart = (state: CartState) => ({
  lines: state.lines,
  notes: state.notes,
  orderType: state.orderType,
  tableId: state.tableId,
  customerId: state.customerId,
  customerName: state.customerName,
  charges: state.charges,
  held: state.held,
  taxRule: state.taxRule,
  idempotencyKey: state.idempotencyKey,
  hydrated: state.hydrated,
  hydrate: state.hydrate,
  addLine: state.addLine,
  changeQuantity: state.changeQuantity,
  removeLine: state.removeLine,
  clear: state.clear,
  setNotes: state.setNotes,
  setOrderType: state.setOrderType,
  setTableId: state.setTableId,
  setCustomer: state.setCustomer,
  setCharges: state.setCharges,
  setCharge: state.setCharge,
  setTaxRule: state.setTaxRule,
  setIdempotencyKey: state.setIdempotencyKey,
  hold: state.hold,
  resume: state.resume,
  reset: state.reset,
});

const emptySnapshot: PosCartSnapshot = {
  lines: [],
  notes: "",
  orderType: "DINE_IN",
  charges: { ...EMPTY_CHARGES },
};

function readPersisted(): Partial<PersistedCart> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<PersistedCart>) : {};
  } catch {
    return {};
  }
}

function writePersisted(state: CartState): void {
  if (typeof window === "undefined") return;
  const snapshot: PersistedCart = {
    lines: state.lines,
    notes: state.notes,
    orderType: state.orderType,
    tableId: state.tableId,
    customerId: state.customerId,
    customerName: state.customerName,
    charges: state.charges,
    held: state.held,
    idempotencyKey: state.idempotencyKey,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Storage can be unavailable in private browsing; the cart still works in memory.
  }
}

export const useCartStore = create<CartState>((set, get) => {
  const commit = (patch: Partial<CartState>) => {
    set(patch);
    writePersisted(get());
  };

  return {
    ...emptySnapshot,
    held: null,
    taxRule: DEFAULT_TAX_RULE,
    hydrated: false,

    hydrate: () => {
      if (get().hydrated) return;
      const saved = readPersisted();
      set({
        lines: Array.isArray(saved.lines) ? saved.lines : [],
        notes: saved.notes ?? "",
        orderType: saved.orderType ?? "DINE_IN",
        tableId: saved.tableId,
        customerId: saved.customerId,
        customerName: saved.customerName,
        charges: saved.charges ? { ...EMPTY_CHARGES, ...saved.charges } : { ...EMPTY_CHARGES },
        held: saved.held ?? null,
        idempotencyKey: saved.idempotencyKey,
        hydrated: true,
      });
    },

    addLine: (line) => commit({ lines: addCartLine(get().lines, line), idempotencyKey: undefined }),
    changeQuantity: (key, delta) =>
      commit({ lines: changeLineQuantity(get().lines, key, delta), idempotencyKey: undefined }),
    removeLine: (key) => commit({ lines: removeCartLine(get().lines, key), idempotencyKey: undefined }),
    clear: () => commit({ ...emptySnapshot, charges: { ...EMPTY_CHARGES }, idempotencyKey: undefined }),

    setNotes: (notes) => commit({ notes, idempotencyKey: undefined }),
    setOrderType: (orderType) =>
      commit({
        orderType,
        tableId: orderType === "DINE_IN" ? get().tableId : undefined,
        idempotencyKey: undefined,
      }),
    setTableId: (tableId) => commit({ tableId, idempotencyKey: undefined }),
    setCustomer: (customer) =>
      commit({ customerId: customer?.id, customerName: customer?.name, idempotencyKey: undefined }),
    setCharges: (charges) => commit({ charges: { ...EMPTY_CHARGES, ...charges }, idempotencyKey: undefined }),
    setCharge: (key, minor) =>
      commit({
        charges: { ...get().charges, [key]: Math.max(0, Math.floor(minor) || 0) },
        idempotencyKey: undefined,
      }),
    setTaxRule: (taxRule) => {
      const current = get().taxRule;
      const unchanged =
        current.cgstRate === taxRule.cgstRate &&
        current.sgstRate === taxRule.sgstRate &&
        current.igstRate === taxRule.igstRate &&
        current.mode === taxRule.mode &&
        current.interState === taxRule.interState;
      if (unchanged) return;
      commit({ taxRule, idempotencyKey: undefined });
    },
    setIdempotencyKey: (key) => commit({ idempotencyKey: key }),

    hold: () => {
      const state = get();
      if (state.lines.length === 0) return false;
      const snapshot: PosCartSnapshot = {
        lines: state.lines,
        notes: state.notes,
        orderType: state.orderType,
        tableId: state.tableId,
        customerId: state.customerId,
        customerName: state.customerName,
        charges: state.charges,
        idempotencyKey: state.idempotencyKey,
      };
      commit({ held: snapshot, ...emptySnapshot, charges: { ...EMPTY_CHARGES }, idempotencyKey: undefined });
      return true;
    },
    resume: () => {
      const held = get().held;
      if (!held || held.lines.length === 0) return false;
      commit({ ...held, held: null });
      return true;
    },

    reset: () => {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Storage may be unavailable; in-memory state is still cleared.
      }
      set({
        ...emptySnapshot,
        held: null,
        taxRule: DEFAULT_TAX_RULE,
        idempotencyKey: undefined,
        hydrated: get().hydrated,
      });
    },
  };
});
