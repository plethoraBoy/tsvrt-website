"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { LooseMenuRecord } from "@restaurant-pos/pos-core";
import type { TaxRule } from "@restaurant-pos/types";
import api from "@/lib/api";
import { queryKeys, queryOptionsFor } from "@/lib/query/keys";
import { DEFAULT_TAX_RULE, type PosCustomer } from "@/store/cartStore";

const EMPTY_MENU: LooseMenuRecord[] = [];
const EMPTY_FLOORS: FloorRecord[] = [];
const EMPTY_CUSTOMERS: PosCustomer[] = [];

export interface CategoryRecord {
  id: string;
  name: string;
  nameTa?: string | null;
  sortOrder?: number;
}

export interface FloorTableRecord {
  id: string;
  number: string;
  capacity: number;
  status: string;
}

export interface FloorRecord {
  id: string;
  name: string;
  tables: FloorTableRecord[];
}

interface TaxConfigRecord {
  id?: string;
  cgst: number | string;
  sgst: number | string;
  igst: number | string;
  active?: boolean;
}

export function usePosData(branchId?: string) {
  const categories = useQuery({
    queryKey: queryKeys.menu.categories(),
    queryFn: async () => (await api.get<CategoryRecord[]>("/categories")).data,
    ...queryOptionsFor("menu"),
  });

  const menuItems = useQuery({
    queryKey: queryKeys.menu.items(),
    queryFn: async () => (await api.get<LooseMenuRecord[]>("/menu-items")).data,
    // A stable empty array avoids re-rendering POS consumers on empty results.
    select: (rows) => rows ?? EMPTY_MENU,
    ...queryOptionsFor("menu"),
  });

  const floors = useQuery({
    queryKey: queryKeys.tables.floors(branchId),
    queryFn: async () =>
      (await api.get<FloorRecord[]>("/floors", { params: { branchId } })).data,
    select: (rows) => rows ?? EMPTY_FLOORS,
    ...queryOptionsFor("tables"),
  });

  const customers = useQuery({
    queryKey: queryKeys.customers.pos(),
    queryFn: async () => (await api.get<PosCustomer[]>("/customers")).data,
    select: (rows) => rows ?? EMPTY_CUSTOMERS,
    ...queryOptionsFor("customers"),
  });

  const taxConfigs = useQuery({
    queryKey: queryKeys.payments.taxConfigs(),
    queryFn: async () => (await api.get<TaxConfigRecord[]>("/payments/tax-configs")).data,
    ...queryOptionsFor("payments"),
  });

  const taxRule: TaxRule = useMemo(() => {
    const active = taxConfigs.data?.find((config) => config.active) ?? taxConfigs.data?.[0];
    if (!active) return DEFAULT_TAX_RULE;
    return {
      cgstRate: Number(active.cgst) || 0,
      sgstRate: Number(active.sgst) || 0,
      igstRate: Number(active.igst) || 0,
      mode: "EXCLUSIVE",
      interState: false,
    };
  }, [taxConfigs.data]);

  return { categories, menuItems, floors, customers, taxRule };
}
