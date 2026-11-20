"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { LooseMenuRecord } from "@restaurant-pos/pos-core";
import type { TaxRule } from "@restaurant-pos/types";
import api from "@/lib/api";
import { DEFAULT_TAX_RULE, type PosCustomer } from "@/store/cartStore";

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
    queryKey: ["categories"],
    queryFn: async () => (await api.get<CategoryRecord[]>("/categories")).data,
  });

  const menuItems = useQuery({
    queryKey: ["menuItems", "pos"],
    queryFn: async () => (await api.get<LooseMenuRecord[]>("/menu-items")).data,
  });

  const floors = useQuery({
    queryKey: ["floors", branchId],
    queryFn: async () =>
      (await api.get<FloorRecord[]>("/floors", { params: { branchId } })).data,
  });

  const customers = useQuery({
    queryKey: ["customers", "pos"],
    queryFn: async () => (await api.get<PosCustomer[]>("/customers")).data,
  });

  const taxConfigs = useQuery({
    queryKey: ["tax-configs"],
    queryFn: async () => (await api.get<TaxConfigRecord[]>("/payments/tax-configs")).data,
    staleTime: 5 * 60_000,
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
