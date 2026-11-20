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
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import PosStepper from "./PosStepper";

export interface CustomizationEditorProps {
  item: PosMenuItemView | null;
  locale: string;
  largeControls?: boolean;
  onClose: () => void;
  onAdd: (line: PosCartLine) => void;
}

function priceDeltaLabel(amountMinor: number, locale: string): string {
  const sign = amountMinor > 0 ? "+" : amountMinor < 0 ? "−" : "";
  return `${sign}${formatMinor(Math.abs(amountMinor), locale)}`;
}

export default function CustomizationEditor({
  item,
  locale,
  largeControls = false,
  onClose,
  onAdd,
}: CustomizationEditorProps) {
  const t = useTranslations();
  const baseId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [variantId, setVariantId] = useState<string | undefined>(
    () => item?.variants.find((variant) => variant.available)?.id,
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

  const preview = useMemo(
    () =>
      item
        ? buildCartLine(item, { variantId, addonIds, quantity, notes })
        : null,
    [item, variantId, addonIds, quantity, notes],
  );

  const groupState = useMemo(
    () =>
      (item?.addonGroups ?? []).map((group) => {
        const selectedCount = group.addons.filter((addon) => addonIds.includes(addon.id)).length;
        const minimum = group.required ? Math.max(1, group.minSelect) : group.minSelect;
        return { group, selectedCount, minimum };
      }),
    [item, addonIds],
  );

  const missingHintIds = groupState
    .filter(({ selectedCount, minimum }) => selectedCount < minimum)
    .map(({ group }) => `${baseId}-hint-${group.id}`)
    .join(" ");
  const hasMissingSelection = missingHintIds.length > 0;

  if (!item || !preview) return null;

  const toggleAddon = (addonId: string, maxSelect: number, groupAddonIds: string[]) => {
    setAddonIds((current) => {
      if (current.includes(addonId)) return current.filter((entry) => entry !== addonId);
      const selectedInGroup = current.filter((entry) => groupAddonIds.includes(entry)).length;
      if (maxSelect > 0 && selectedInGroup >= maxSelect) return current;
      return [...current, addonId];
    });
  };

  const optionClass = (selected: boolean, disabled: boolean) =>
    cn(
      "relative flex cursor-pointer flex-col items-start gap-1 rounded-2xl border p-3 pr-9 text-left font-semibold transition peer-focus-visible:outline-none peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20",
      largeControls ? "min-h-20 text-base" : "min-h-16 text-sm",
      disabled && "cursor-not-allowed opacity-40",
      selected
        ? "border-primary bg-primary/10 text-primary ring-4 ring-primary/10"
        : "border-line bg-surface text-foreground hover:border-primary",
    );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-overlay p-3 backdrop-blur-md sm:p-5"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={localizedItemName(item, locale)}
        aria-describedby={hasMissingSelection ? missingHintIds : undefined}
        tabIndex={-1}
        className="animate-fade-in flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-line bg-card text-foreground shadow-lift outline-none"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line bg-gradient-to-br from-primary/10 via-card to-card p-5 sm:p-6">
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-primary">
              {t("pos.customize.title", { defaultValue: "Customize item" })}
            </div>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
              {localizedItemName(item, locale)}
            </h2>
            {item.description && <p className="mt-2 text-sm text-muted">{item.description}</p>}
          </div>
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-card text-muted transition hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            onClick={onClose}
            aria-label={t("common.actions.close")}
          >
            <X size={20} aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {item.variants.length > 0 && (
            <fieldset className="m-0 border-0 p-0">
              <legend className="mb-2.5 text-sm font-bold">{t("pos.variant")}</legend>
              <div
                role="radiogroup"
                aria-label={t("pos.variant")}
                className={cn("grid gap-2 sm:grid-cols-3", largeControls ? "grid-cols-1" : "grid-cols-2")}
              >
                {item.variants.map((variant) => {
                  const inputId = `${baseId}-variant-${variant.id}`;
                  const selected = variantId === variant.id;
                  return (
                    <label key={variant.id} htmlFor={inputId} className="relative block">
                      <input
                        id={inputId}
                        type="radio"
                        name={`${baseId}-variant`}
                        className="peer sr-only"
                        checked={selected}
                        disabled={!variant.available}
                        onChange={() => setVariantId(variant.id)}
                      />
                      <span className={optionClass(selected, !variant.available)}>
                        <span>{variant.name}</span>
                        {variant.priceDeltaMinor !== 0 && (
                          <small className="text-xs font-bold text-muted">
                            {t("pos.customize.priceChange", {
                              amount: priceDeltaLabel(variant.priceDeltaMinor, locale),
                              defaultValue: "{amount}",
                            })}
                          </small>
                        )}
                        {selected && <Check size={16} className="absolute right-3 top-3" aria-hidden />}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {groupState.map(({ group, selectedCount, minimum }) => {
            const groupAddonIds = group.addons.map((addon) => addon.id);
            const atGroupLimit = group.maxSelect > 0 && selectedCount >= group.maxSelect;
            const hintId = `${baseId}-hint-${group.id}`;
            return (
              <fieldset className="m-0 border-0 p-0" key={group.id}>
                <legend className="mb-2.5 flex flex-wrap items-center gap-2 text-sm font-bold">
                  <span>{group.name}</span>
                  {minimum > 0 && (
                    <span className="rounded-full bg-terracotta/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-terracotta">
                      {t("pos.customize.required", { defaultValue: "Required" })}
                    </span>
                  )}
                  {group.maxSelect > 0 && (
                    <small className="text-xs font-medium text-muted">
                      {t("pos.customize.maxSelect", {
                        count: group.maxSelect,
                        defaultValue: "Max {count}",
                      })}
                    </small>
                  )}
                </legend>
                {selectedCount < minimum && (
                  <p id={hintId} className="mb-2 text-xs font-semibold text-terracotta">
                    {t("pos.customize.minSelect", {
                      count: minimum,
                      defaultValue: "Choose at least {count}",
                    })}
                  </p>
                )}
                <div
                  className={cn(
                    "grid gap-2 sm:grid-cols-3",
                    largeControls ? "grid-cols-1" : "grid-cols-2",
                  )}
                >
                  {group.addons.map((addon) => {
                    const inputId = `${baseId}-addon-${addon.id}`;
                    const selected = addonIds.includes(addon.id);
                    const disabled = !addon.available || (atGroupLimit && !selected);
                    return (
                      <label key={addon.id} htmlFor={inputId} className="relative block">
                        <input
                          id={inputId}
                          type="checkbox"
                          className="peer sr-only"
                          checked={selected}
                          disabled={disabled}
                          onChange={() => toggleAddon(addon.id, group.maxSelect, groupAddonIds)}
                        />
                        <span className={optionClass(selected, disabled)}>
                          <span>{addon.name}</span>
                          <small className="text-xs font-bold text-muted">
                            {t("pos.customize.priceChange", {
                              amount: priceDeltaLabel(addon.priceMinor, locale),
                              defaultValue: "{amount}",
                            })}
                          </small>
                          {selected && <Check size={16} className="absolute right-3 top-3" aria-hidden />}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}

          <div className="flex flex-wrap items-end gap-4">
            <div>
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-muted">
                {t("common.labels.quantity")}
              </div>
              <PosStepper
                value={quantity}
                onChange={setQuantity}
                largeControls={largeControls}
              />
            </div>
            <label className="min-w-48 flex-1">
              <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-muted">
                {t("pos.cart.itemNotes")}
              </span>
              <input
                className={cn(
                  "w-full rounded-xl border border-line bg-surface px-3 text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10",
                  largeControls ? "min-h-14 py-3 text-base" : "py-2.5 text-sm",
                )}
                value={notes}
                maxLength={1000}
                onChange={(event) => setNotes(event.target.value)}
                placeholder={t("pos.cart.specialInstructions")}
                aria-label={t("pos.cart.itemNotes")}
              />
            </label>
          </div>
        </div>

        <footer className="flex shrink-0 gap-2 border-t border-line bg-surface p-4 sm:p-5">
          <button
            type="button"
            className={cn(
              "inline-flex items-center justify-center rounded-xl border border-line bg-card px-5 font-bold text-foreground transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20",
              largeControls ? "min-h-14 text-base" : "py-3 text-sm",
            )}
            onClick={onClose}
          >
            {t("common.actions.cancel")}
          </button>
          <button
            type="button"
            disabled={hasMissingSelection}
            aria-describedby={hasMissingSelection ? missingHintIds : undefined}
            className={cn(
              "inline-flex flex-1 items-center justify-between rounded-xl bg-primary px-5 font-bold text-primary-contrast shadow-card transition hover:-translate-y-px hover:shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 disabled:pointer-events-none disabled:opacity-50",
              largeControls ? "min-h-16 text-base" : "min-h-12 text-sm",
            )}
            onClick={() => {
              onAdd(preview);
              onClose();
            }}
          >
            <span>{t("pos.item.add")}</span>
            <span className="tabular-nums">
              {formatMinor(lineUnitMinor(preview) * preview.quantity, locale)}
            </span>
          </button>
        </footer>
      </div>
    </div>
  );
}
