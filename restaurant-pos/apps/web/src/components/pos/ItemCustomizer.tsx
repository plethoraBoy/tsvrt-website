"use client";

import {
  buildCartLine,
  formatMinor,
  lineUnitMinor,
  localizedItemName,
  type PosCartLine,
  type PosMenuItemView,
} from "@restaurant-pos/pos-core";
import { Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Stepper } from "./ui";

interface ItemCustomizerProps {
  item: PosMenuItemView | null;
  locale: string;
  onClose: () => void;
  onAdd: (line: PosCartLine) => void;
}

const labelClass = "mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-muted";

export default function ItemCustomizer({ item, locale, onClose, onAdd }: ItemCustomizerProps) {
  const t = useTranslations();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [variantId, setVariantId] = useState<string | undefined>(
    () => item?.variants[0]?.id,
  );
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!item) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    dialogRef.current?.focus();
    return () => window.removeEventListener("keydown", handleKey);
  }, [item, onClose]);

  const preview = useMemo(() => {
    if (!item) return null;
    return buildCartLine(item, { variantId, addonIds, quantity, notes });
  }, [item, variantId, addonIds, quantity, notes]);

  if (!item || !preview) return null;

  const toggleAddon = (id: string, maxSelect: number) => {
    setAddonIds((current) => {
      if (current.includes(id)) return current.filter((entry) => entry !== id);
      if (maxSelect > 0 && current.length >= maxSelect) return current;
      return [...current, id];
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-overlay p-3 backdrop-blur-md sm:p-5"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        className="animate-fade-in flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-line bg-card text-foreground shadow-lift outline-none"
        role="dialog"
        aria-modal="true"
        aria-label={localizedItemName(item, locale)}
        tabIndex={-1}
        ref={dialogRef}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line bg-gradient-to-br from-primary/10 via-card to-card p-5 sm:p-6">
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">
              {t("pos.item.add")}
            </div>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
              {localizedItemName(item, locale)}
            </h2>
            {item.description && <p className="mt-2 text-sm text-muted">{item.description}</p>}
          </div>
          <button
            type="button"
            className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-card text-muted transition hover:bg-primary/10 hover:text-primary"
            onClick={onClose}
            aria-label={t("common.actions.close")}
          >
            <X size={18} aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {item.variants.length > 0 && (
            <fieldset className="m-0 border-0 p-0">
              <legend className="mb-2.5 text-sm font-bold">{t("pos.variant")}</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {item.variants.map((variant) => {
                  const selected = variantId === variant.id;
                  return (
                    <button
                      type="button"
                      key={variant.id}
                      disabled={!variant.available}
                      aria-pressed={selected}
                      className={cn(
                        "relative flex min-h-16 flex-col items-start gap-1 rounded-2xl border p-3 pr-9 text-left text-sm font-semibold transition hover:-translate-y-px disabled:cursor-not-allowed disabled:opacity-40",
                        selected
                          ? "border-primary bg-primary/10 text-primary ring-4 ring-primary/10"
                          : "border-line bg-surface text-foreground hover:border-primary",
                      )}
                      onClick={() => setVariantId(variant.id)}
                    >
                      <span>{variant.name}</span>
                      {variant.priceDeltaMinor !== 0 && (
                        <small className="text-xs font-bold text-muted">
                          {variant.priceDeltaMinor > 0 ? "+" : ""}
                          {formatMinor(variant.priceDeltaMinor, locale)}
                        </small>
                      )}
                      {selected && <Check size={15} className="absolute right-3 top-3" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {item.addonGroups.map((group) => (
            <fieldset className="m-0 border-0 p-0" key={group.id}>
              <legend className="mb-2.5 text-sm font-bold">
                {group.name}
                {group.required && <span className="text-terracotta"> *</span>}
                {group.maxSelect > 0 && <small className="text-xs font-medium text-muted"> · max {group.maxSelect}</small>}
              </legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {group.addons.map((addon) => {
                  const selected = addonIds.includes(addon.id);
                  return (
                    <button
                      type="button"
                      key={addon.id}
                      disabled={!addon.available}
                      className={cn(
                        "relative flex min-h-16 flex-col items-start gap-1 rounded-2xl border p-3 pr-9 text-left text-sm font-semibold transition hover:-translate-y-px disabled:cursor-not-allowed disabled:opacity-40",
                        selected
                          ? "border-primary bg-primary/10 text-primary ring-4 ring-primary/10"
                          : "border-line bg-surface text-foreground hover:border-primary",
                      )}
                      aria-pressed={selected}
                      onClick={() => toggleAddon(addon.id, group.maxSelect)}
                    >
                      <span>{addon.name}</span>
                      {addon.priceMinor !== 0 && (
                        <small className="text-xs font-bold text-muted">+{formatMinor(addon.priceMinor, locale)}</small>
                      )}
                      {selected && <Check size={15} className="absolute right-3 top-3" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <div className="flex flex-wrap items-end gap-4">
            <div>
              <div className={labelClass}>{t("common.labels.quantity")}</div>
              <Stepper value={quantity} onChange={setQuantity} />
            </div>
            <label className="min-w-48 flex-1">
              <span className={labelClass}>{t("pos.cart.itemNotes")}</span>
              <input
                className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                value={notes}
                maxLength={1000}
                onChange={(event) => setNotes(event.target.value)}
                placeholder={t("pos.cart.specialInstructions")}
              />
            </label>
          </div>
        </div>

        <footer className="flex shrink-0 gap-2 border-t border-line bg-surface p-4 sm:p-5">
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-xl border border-line bg-card px-5 py-3 text-sm font-bold text-foreground transition hover:border-primary hover:text-primary"
            onClick={onClose}
          >
            {t("common.actions.cancel")}
          </button>
          <button
            type="button"
            className="inline-flex min-h-12 flex-1 items-center justify-between rounded-xl bg-primary px-5 text-sm font-bold text-primary-contrast shadow-card transition hover:-translate-y-px hover:shadow-lift"
            onClick={() => {
              onAdd(preview);
              onClose();
            }}
          >
            <span>{t("pos.item.add")}</span>
            <span className="tabular-nums">{formatMinor(lineUnitMinor(preview) * preview.quantity, locale)}</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
