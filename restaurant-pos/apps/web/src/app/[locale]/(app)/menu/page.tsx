"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Edit, Plus, Settings, Trash2 } from "lucide-react";
import api from "@/lib/api";
import { useMoney } from "@/lib/format";
import { useAuthStore } from "@/store/authStore";
import { BranchPriceEditor } from "@/components/menu/BranchPriceEditor";
import { CsvControls } from "@/components/menu/CsvControls";
import { ImageMetadataFields } from "@/components/menu/ImageMetadataFields";
import { ScheduleEditor } from "@/components/menu/ScheduleEditor";
import { VariantAddonEditor } from "@/components/menu/VariantAddonEditor";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/PageStates";
import type { ApiCategory, ApiMenuItem, ImageMetadata, MenuItemForm } from "@/lib/menu/types";

const stations = ["MAIN", "GRILL", "BEVERAGES", "DESSERTS", "BAKERY"] as const;

const emptyItem: MenuItemForm = {
  name: "",
  price: 0,
  categoryId: "",
  isVeg: true,
  available: true,
  taxRate: 5,
  station: "MAIN",
  description: "",
  imageUrl: "",
  imageAlt: "",
  imageCredit: "",
};

interface EditingState {
  id?: string;
}

export default function MenuPage() {
  const t = useTranslations();
  const money = useMoney();
  const queryClient = useQueryClient();
  const branchId = useAuthStore((state) => state.user?.branchId);
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [form, setForm] = useState<MenuItemForm>(emptyItem);
  const [categoryName, setCategoryName] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const refreshMenu = () => {
    queryClient.invalidateQueries({ queryKey: ["menuItems"] });
    queryClient.invalidateQueries({ queryKey: ["categories"] });
  };

  const { data: categories } = useQuery<ApiCategory[]>({
    queryKey: ["categories"],
    queryFn: async () => (await api.get<ApiCategory[]>("/categories")).data,
  });
  const { data: items, isLoading, isError } = useQuery<ApiMenuItem[]>({
    queryKey: ["menuItems"],
    queryFn: async () => (await api.get<ApiMenuItem[]>("/menu-items")).data,
  });

  const save = useMutation({
    mutationFn: async (): Promise<ApiMenuItem> => {
      if (editing?.id) return (await api.put<ApiMenuItem>(`/menu-items/${editing.id}`, form)).data;
      return (await api.post<ApiMenuItem>("/menu-items", form)).data;
    },
    onSuccess: (item) => {
      refreshMenu();
      setEditing(null);
      if (item?.id) setSelectedItemId(item.id);
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/menu-items/${id}`);
      return id;
    },
    onSuccess: (id) => {
      refreshMenu();
      setSelectedItemId((current) => (current === id ? null : current));
    },
  });

  const saveCategory = useMutation({
    mutationFn: async () => (await api.post<ApiCategory>("/categories", { name: categoryName, branchId })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setCategoryName("");
    },
  });

  const openNew = () => {
    setForm({ ...emptyItem, categoryId: categories?.[0]?.id || "" });
    setEditing({});
  };

  const openEdit = (item: ApiMenuItem) => {
    setForm({
      name: item.name,
      price: Number(item.price || 0),
      categoryId: item.categoryId,
      isVeg: item.isVeg,
      available: item.available,
      taxRate: Number(item.taxRate || 0),
      station: item.station || "MAIN",
      description: item.description || "",
      imageUrl: item.imageUrl || "",
      imageAlt: item.imageAlt || "",
      imageCredit: item.imageCredit || "",
    });
    setEditing({ id: item.id });
  };

  const imageValue = (): ImageMetadata => ({
    imageUrl: form.imageUrl,
    imageAlt: form.imageAlt,
    imageCredit: form.imageCredit,
  });

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="page-title">{t("menu.title")}</h1>
        <button type="button" onClick={openNew} className="btn-primary self-start text-xs sm:text-sm">
          <Plus size={16} aria-hidden="true" /> {t("menu.addItem")}
        </button>
      </div>

      <CsvControls onImported={refreshMenu} />

      <div className="card flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(categories ?? []).map((category) => (
            <span key={category.id} className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium">
              {category.name}{" "}
              <span className="font-bold text-primary tabular-nums">({category.items?.length ?? 0})</span>
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            className="control-input min-w-48 flex-1 text-sm lg:max-w-64"
            placeholder={t("menu.addCategory")}
            aria-label={t("menu.addCategory")}
            value={categoryName}
            onChange={(event) => setCategoryName(event.target.value)}
          />
          <button
            type="button"
            onClick={() => saveCategory.mutate()}
            disabled={!categoryName}
            className="btn-secondary text-xs sm:text-sm"
          >
            {t("common.actions.add")}
          </button>
        </div>
      </div>

      {isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
      {isError ? <ErrorState label={t("common.states.error")} /> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {(items ?? []).map((item) => (
          <article
            key={item.id}
            className="card flex flex-col gap-2 p-4 transition duration-200 hover:-translate-y-px hover:border-primary/40 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:shadow-card"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold leading-snug">{item.name}</h2>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="rounded-lg border border-line bg-surface p-1.5 transition motion-reduce:transition-none hover:border-primary hover:text-primary"
                  aria-label={t("common.actions.edit")}
                >
                  <Edit size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedItemId(item.id)}
                  className="rounded-lg border border-line bg-surface p-1.5 transition motion-reduce:transition-none hover:border-primary hover:text-primary"
                  aria-label={t("menu.actions.configure")}
                >
                  <Settings size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => remove.mutate(item.id)}
                  className="rounded-lg border border-line bg-surface p-1.5 text-danger transition motion-reduce:transition-none hover:border-danger"
                  aria-label={t("common.actions.delete")}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
            <p className="text-xs text-muted">
              {item.category?.name} | {t(item.isVeg ? "menu.values.veg" : "menu.values.nonVeg")} |{" "}
              {t(`menu.stations.${item.station || "MAIN"}`)}
            </p>
            <p className="text-lg font-bold tabular-nums">{money(Number(item.price || 0))}</p>
            <p className={`text-xs font-semibold ${item.available ? "text-success" : "text-danger"}`}>
              {t(item.available ? "menu.values.available" : "menu.values.unavailable")}
            </p>
          </article>
        ))}
        {!isLoading && !isError && !(items ?? []).length ? (
          <EmptyState label={t("common.states.empty")} className="sm:col-span-2 xl:col-span-3" />
        ) : null}
      </div>

      {selectedItemId ? (
        <section className="space-y-3">
          <h2 className="section-title">{t("menu.sections.details")}</h2>
          <VariantAddonEditor itemId={selectedItemId} />
          <ScheduleEditor itemId={selectedItemId} />
          <BranchPriceEditor itemId={selectedItemId} />
        </section>
      ) : null}

      {editing ? (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="menu-item-title">
            <h2 id="menu-item-title" className="border-b border-line pb-3 text-lg font-bold">
              {editing.id ? t("common.actions.edit") : t("common.actions.add")}
            </h2>
            <input
              className="control-input"
              placeholder={t("common.labels.name")}
              aria-label={t("common.labels.name")}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
            <select
              className="control-input"
              value={form.categoryId}
              aria-label={t("menu.fields.category")}
              onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
            >
              {(categories ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <input
              className="control-input tabular-nums"
              type="number"
              placeholder={t("menu.fields.price")}
              aria-label={t("menu.fields.price")}
              value={form.price}
              onChange={(event) => setForm({ ...form, price: Number(event.target.value) })}
            />
            <input
              className="control-input tabular-nums"
              type="number"
              placeholder={t("common.labels.taxRate")}
              aria-label={t("common.labels.taxRate")}
              value={form.taxRate}
              onChange={(event) => setForm({ ...form, taxRate: Number(event.target.value) })}
            />
            <select
              className="control-input"
              value={form.station}
              aria-label={t("menu.fields.station")}
              onChange={(event) => setForm({ ...form, station: event.target.value })}
            >
              {stations.map((station) => (
                <option key={station} value={station}>
                  {t(`menu.stations.${station}`)}
                </option>
              ))}
            </select>
            <textarea
              className="control-input"
              placeholder={t("menu.description")}
              aria-label={t("menu.description")}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
            <ImageMetadataFields
              value={imageValue()}
              onChange={(metadata) => setForm({ ...form, ...metadata })}
            />
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isVeg}
                  onChange={(event) => setForm({ ...form, isVeg: event.target.checked })}
                />
                {t("menu.fields.veg")}
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.available}
                  onChange={(event) => setForm({ ...form, available: event.target.checked })}
                />
                {t("menu.fields.available")}
              </label>
            </div>
            <div className="flex gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="btn-secondary flex-1"
              >
                {t("common.actions.cancel")}
              </button>
              <button
                type="button"
                onClick={() => save.mutate()}
                disabled={!form.name}
                className="btn-primary flex-1"
              >
                {t("common.actions.save")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
