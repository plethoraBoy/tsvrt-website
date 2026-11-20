"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import api from "@/lib/api";
import { useMoney } from "@/lib/format";
import { toDecimalNumber } from "@/lib/inventory/decimal";
import IngredientBatchPanel from "@/components/inventory/IngredientBatchPanel";
import LowStockAlerts from "@/components/inventory/LowStockAlerts";
import PurchaseOrderReceivePanel from "@/components/inventory/PurchaseOrderReceivePanel";
import SupplierPerformanceSummary from "@/components/inventory/SupplierPerformanceSummary";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/PageStates";
import type {
  IngredientRecord,
  InventoryRecord,
  PurchaseOrderRecord,
  SupplierRecord,
} from "@/lib/inventory/types";
import { useAuthStore } from "@/store/authStore";

const tabs = ["stock", "ingredients", "batches", "suppliers", "purchaseOrders"] as const;

export default function InventoryPage() {
  const t = useTranslations();
  const money = useMoney();
  const queryClient = useQueryClient();
  const branchId = useAuthStore((state) => state.user?.branchId);
  const [tab, setTab] = useState<(typeof tabs)[number]>("ingredients");
  const [ingredientForm, setIngredientForm] = useState({
    name: "",
    unit: "",
    minStock: 0,
    costPerUnit: 0,
  });
  const [showIngredient, setShowIngredient] = useState(false);

  const ingredientsQuery = useQuery({
    queryKey: ["ingredients"],
    queryFn: async () => (await api.get<IngredientRecord[]>("/ingredients")).data,
  });
  const inventoryQuery = useQuery({
    queryKey: ["inventory", branchId],
    queryFn: async () =>
      (await api.get<InventoryRecord[]>("/ingredients/inventory", { params: { branchId } })).data,
  });
  const suppliersQuery = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => (await api.get<SupplierRecord[]>("/ingredients/suppliers")).data,
  });
  const purchaseOrdersQuery = useQuery({
    queryKey: ["purchaseOrders"],
    queryFn: async () =>
      (await api.get<PurchaseOrderRecord[]>("/ingredients/purchase-orders")).data,
  });

  const ingredients = ingredientsQuery.data ?? [];
  const inventory = inventoryQuery.data ?? [];
  const suppliers = suppliersQuery.data ?? [];
  const purchaseOrders = purchaseOrdersQuery.data ?? [];

  const saveIngredient = useMutation({
    mutationFn: async () => (await api.post<IngredientRecord>("/ingredients", ingredientForm)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ingredients"] });
      setShowIngredient(false);
      setIngredientForm({ name: "", unit: "", minStock: 0, costPerUnit: 0 });
    },
  });

  const adjust = useMutation({
    mutationFn: async ({ ingredientId, quantity }: { ingredientId: string; quantity: number }) =>
      (
        await api.post<InventoryRecord>("/ingredients/inventory/adjust", {
          branchId,
          ingredientId,
          quantity,
          type: "ADJUSTMENT",
        })
      ).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["inventory"] }),
  });

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <div className="flex flex-col gap-4 border-b border-line pb-5">
        <h1 className="page-title">{t("inventory.title")}</h1>
        <div className="card flex flex-wrap gap-1.5 p-3" role="group" aria-label={t("inventory.title")}>
          {tabs.map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={tab === value ? "chip chip-active text-xs" : "chip text-xs transition motion-reduce:transition-none hover:border-primary/40 hover:text-primary sm:text-sm"}
            >
              {t(`inventory.sections.${value}`)}
            </button>
          ))}
        </div>
      </div>

      {tab === "ingredients" && (
        <div className="space-y-3">
          <div className="flex justify-start">
            <button
              type="button"
              onClick={() => setShowIngredient(true)}
              className="btn-primary self-start text-xs sm:text-sm"
            >
              <Plus size={16} aria-hidden="true" /> {t("inventory.actions.addIngredient")}
            </button>
          </div>
          {ingredientsQuery.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
          {ingredientsQuery.isError ? <ErrorState label={t("common.states.error")} /> : null}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {ingredients.map((ingredient) => (
              <article
                key={ingredient.id}
                className="card space-y-2 p-4 transition duration-200 hover:-translate-y-px hover:border-primary/40 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:shadow-card"
              >
                <h2 className="font-semibold">{ingredient.name}</h2>
                <div className="flex flex-wrap gap-x-2 text-xs text-muted tabular-nums">
                  <span className="rounded-md bg-surface px-2 py-0.5 font-medium text-foreground">{ingredient.unit}</span>
                  <span>| {t("common.labels.minStock")}: {ingredient.minStock} |</span>
                </div>
                <p className="text-sm font-semibold text-primary tabular-nums">
                  {t("inventory.fields.costPerUnit")}: {money(Number(ingredient.costPerUnit || 0))}
                </p>
              </article>
            ))}
            {!ingredientsQuery.isLoading && !ingredientsQuery.isError && !ingredients.length ? (
              <EmptyState label={t("common.states.empty")} className="sm:col-span-2 xl:col-span-3" />
            ) : null}
          </div>
          {showIngredient && (
            <div className="modal-backdrop">
              <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ingredient-title">
                <h2 id="ingredient-title" className="border-b border-line pb-3 text-lg font-bold">
                  {t("inventory.actions.addIngredient")}
                </h2>
                <input
                  className="control-input"
                  placeholder={t("common.labels.name")}
                  aria-label={t("common.labels.name")}
                  value={ingredientForm.name}
                  onChange={(event) =>
                    setIngredientForm({ ...ingredientForm, name: event.target.value })
                  }
                />
                <input
                  className="control-input"
                  placeholder={t("inventory.fields.unit")}
                  aria-label={t("inventory.fields.unit")}
                  value={ingredientForm.unit}
                  onChange={(event) =>
                    setIngredientForm({ ...ingredientForm, unit: event.target.value })
                  }
                />
                <input
                  className="control-input tabular-nums"
                  type="number"
                  placeholder={t("common.labels.minStock")}
                  aria-label={t("common.labels.minStock")}
                  value={ingredientForm.minStock}
                  onChange={(event) =>
                    setIngredientForm({
                      ...ingredientForm,
                      minStock: Number(event.target.value),
                    })
                  }
                />
                <input
                  className="control-input tabular-nums"
                  type="number"
                  placeholder={t("inventory.fields.costPerUnit")}
                  aria-label={t("inventory.fields.costPerUnit")}
                  value={ingredientForm.costPerUnit}
                  onChange={(event) =>
                    setIngredientForm({
                      ...ingredientForm,
                      costPerUnit: Number(event.target.value),
                    })
                  }
                />
                <div className="flex gap-2 border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => setShowIngredient(false)}
                    className="btn-secondary flex-1"
                  >
                    {t("common.actions.cancel")}
                  </button>
                  <button
                    type="button"
                    onClick={() => saveIngredient.mutate()}
                    disabled={!ingredientForm.name || !ingredientForm.unit}
                    className="btn-primary flex-1"
                  >
                    {t("common.actions.save")}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "batches" && (
        <IngredientBatchPanel
          branchId={branchId}
          ingredients={ingredients}
          suppliers={suppliers}
          purchaseOrders={purchaseOrders}
          loading={ingredientsQuery.isLoading || suppliersQuery.isLoading || purchaseOrdersQuery.isLoading}
          error={ingredientsQuery.isError || suppliersQuery.isError || purchaseOrdersQuery.isError}
        />
      )}

      {tab === "stock" && (
        <div className="space-y-4">
          <LowStockAlerts
            ingredients={ingredients}
            inventory={inventory}
            loading={inventoryQuery.isLoading || ingredientsQuery.isLoading}
            error={inventoryQuery.isError || ingredientsQuery.isError}
          />
          {inventoryQuery.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
          {inventoryQuery.isError ? <ErrorState label={t("common.states.error")} /> : null}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {inventory.map((item) => (
              <article
                key={item.id ?? item.ingredientId}
                className="card space-y-3 p-4 transition duration-200 hover:-translate-y-px hover:border-primary/40 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:shadow-card"
              >
                <h2 className="font-semibold">{item.ingredient?.name}</h2>
                <p className="text-sm font-medium text-foreground tabular-nums">
                  {t("inventory.fields.stock", {
                    quantity: toDecimalNumber(item.quantity),
                    unit: item.ingredient?.unit || "",
                  })}
                </p>
                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <input
                    type="number"
                    className="table-input w-24 tabular-nums"
                    placeholder={t("inventory.fields.adjustQuantity")}
                    aria-label={t("inventory.fields.adjustQuantity")}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        adjust.mutate({
                          ingredientId: item.ingredientId,
                          quantity: Number(event.currentTarget.value),
                        });
                        event.currentTarget.value = "";
                      }
                    }}
                  />
                  <span className="text-xs text-muted">{t("inventory.fields.enterToAdjust")}</span>
                </div>
              </article>
            ))}
            {!inventoryQuery.isLoading && !inventoryQuery.isError && !inventory.length ? (
              <EmptyState label={t("common.states.empty")} className="sm:col-span-2 xl:col-span-3" />
            ) : null}
          </div>
        </div>
      )}

      {tab === "suppliers" && (
        <div className="space-y-4">
          <SupplierPerformanceSummary
            orders={purchaseOrders}
            suppliers={suppliers}
            loading={purchaseOrdersQuery.isLoading}
            error={purchaseOrdersQuery.isError}
          />
          {suppliersQuery.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
          {suppliersQuery.isError ? <ErrorState label={t("common.states.error")} /> : null}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {suppliers.map((supplier) => (
              <article
                key={supplier.id}
                className="card space-y-2 p-4 transition duration-200 hover:-translate-y-px hover:border-primary/40 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:shadow-card"
              >
                <h2 className="font-semibold">{supplier.name}</h2>
                <div className="text-xs text-muted tabular-nums">
                  {supplier.contact} | {supplier.phone} | {supplier.email}
                </div>
              </article>
            ))}
            {!suppliersQuery.isLoading && !suppliersQuery.isError && !suppliers.length ? (
              <EmptyState label={t("common.states.empty")} className="sm:col-span-2 xl:col-span-3" />
            ) : null}
          </div>
        </div>
      )}

      {tab === "purchaseOrders" && (
        <PurchaseOrderReceivePanel
          orders={purchaseOrders}
          branchId={branchId}
          loading={purchaseOrdersQuery.isLoading}
          error={purchaseOrdersQuery.isError}
        />
      )}
    </div>
  );
}
