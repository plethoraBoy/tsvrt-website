"use client";

import { formatMinor, localizedItemName, type PosMenuItemView } from "@restaurant-pos/pos-core";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  VerticalTabs,
  VerticalTabsList,
  VerticalTabsTrigger,
} from "@restaurant-pos/ui";
import { AlertCircle, LoaderCircle, Plus, Search, UtensilsCrossed, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import type { CategoryRecord } from "@/hooks/usePosData";

export interface PosMenuGridProps {
  items: PosMenuItemView[];
  categories: CategoryRecord[];
  categoryId?: string;
  onCategoryChange: (id?: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  loading: boolean;
  error?: boolean;
  onSelect: (item: PosMenuItemView) => void;
  /** Immediate add for items that need no choices; falls back to onSelect. */
  onQuickAdd?: (item: PosMenuItemView) => void;
  cartCounts: Record<string, number>;
  largeControls?: boolean;
  className?: string;
}

export default function PosMenuGrid({
  items,
  categories,
  categoryId,
  onCategoryChange,
  search,
  onSearchChange,
  loading,
  error = false,
  onSelect,
  onQuickAdd,
  cartCounts,
  largeControls = false,
  className,
}: PosMenuGridProps) {
  const t = useTranslations();
  const locale = useLocale();
  // Horizontal Tabs and the dedicated VerticalTabs component are separate
  // controls. A vertical rail on a narrow touch screen eats the whole menu
  // viewport, so only use the vertical component at the desktop breakpoint.
  const [verticalCategories, setVerticalCategories] = useState(false);
  useEffect(() => {
    const sync = () => setVerticalCategories(window.innerWidth >= 1024);
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  return (
    <section
      aria-label={t("pos.title")}
      className={cn(
        "card grid min-h-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[var(--layout-pos-menu-rail-width-md)_minmax(0,1fr)] lg:grid-rows-1 xl:grid-cols-[var(--layout-pos-menu-rail-width-lg)_minmax(0,1fr)]",
        className,
      )}
    >
      <div className="flex min-h-0 flex-col gap-3 border-b border-line bg-surface p-3 lg:border-b-0 lg:border-r lg:p-3">
        <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-line bg-card px-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
          <Search size={largeControls ? 18 : 16} aria-hidden className="shrink-0 text-muted" />
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t("pos.searchPlaceholder")}
            aria-label={t("pos.searchPlaceholder")}
            className={cn(
              "min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted",
              largeControls ? "h-12 text-sm" : "h-10 text-sm",
            )}
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label={t("common.actions.close")}
              className="btn-ghost size-8 shrink-0 p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              <X size={16} aria-hidden />
            </button>
          )}
        </div>

        {verticalCategories ? (
          <VerticalTabs
            value={categoryId ?? ""}
            onValueChange={(value) => onCategoryChange(value || undefined)}
            className="min-h-0"
          >
            <VerticalTabsList label={t("pos.categories")} className="min-h-0 gap-1.5">
              <VerticalTabsTrigger
                value=""
                className={cn("shrink-0", largeControls ? "h-12 px-4 text-sm" : "h-8 px-3 text-xs")}
              >
                {t("pos.all")}
              </VerticalTabsTrigger>
              {categories.map((category) => (
                <VerticalTabsTrigger
                  key={category.id}
                  value={category.id}
                  className={cn("shrink-0", largeControls ? "h-12 px-4 text-sm" : "h-8 px-3 text-xs")}
                >
                  {locale.startsWith("ta") && category.nameTa ? category.nameTa : category.name}
                </VerticalTabsTrigger>
              ))}
            </VerticalTabsList>
          </VerticalTabs>
        ) : (
          <Tabs
            value={categoryId ?? ""}
            onValueChange={(value) => onCategoryChange(value || undefined)}
            variant="secondary"
            align="start"
            className="min-h-0"
          >
            <TabsList
              label={t("pos.categories")}
              className="min-h-0 gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <TabsTrigger
                value=""
                className={cn(
                  "shrink-0 justify-start",
                  largeControls ? "h-12 px-4 text-sm" : "h-8 px-3 text-xs",
                )}
              >
                {t("pos.all")}
              </TabsTrigger>
              {categories.map((category) => (
                <TabsTrigger
                  key={category.id}
                  value={category.id}
                  className={cn(
                    "shrink-0 justify-start",
                    largeControls ? "h-12 px-4 text-sm" : "h-8 px-3 text-xs",
                  )}
                >
                  {locale.startsWith("ta") && category.nameTa ? category.nameTa : category.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}
      </div>

      <div className="min-h-0 overflow-y-auto bg-background p-2 sm:p-3">
        {error ? (
          <div
            className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-danger bg-danger-bg p-6 text-center text-danger"
            role="alert"
          >
            <AlertCircle size={18} aria-hidden />
            <p className="text-sm font-semibold">{t("common.states.error")}</p>
          </div>
        ) : loading ? (
          <div
            className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-line bg-card text-muted"
            role="status"
            aria-label={t("common.states.loading")}
          >
            <span className="grid size-9 place-items-center rounded-[var(--radius-md)] bg-accent text-primary">
              <LoaderCircle className="animate-spin" size={18} aria-hidden />
            </span>
            <span className="text-xs font-semibold">{t("common.states.loading")}</span>
          </div>
        ) : items.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-line bg-card p-6 text-center text-muted">
            <span className="grid size-9 place-items-center rounded-[var(--radius-md)] bg-accent text-primary">
              <UtensilsCrossed size={18} aria-hidden />
            </span>
            <p className="text-sm font-semibold">{t("common.states.noResults")}</p>
          </div>
        ) : (
          <div
            className={cn(
              "grid gap-1.5",
              largeControls
                ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4"
                : "grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(var(--layout-menu-tile-min-width),1fr))]",
            )}
          >
            {items.map((item) => {
              const name = localizedItemName(item, locale);
              const count = cartCounts[item.id] ?? 0;
              return (
                <button
                  type="button"
                  key={item.id}
                  disabled={!item.available}
                  onClick={() => (onQuickAdd ?? onSelect)(item)}
                  data-pos-action={onQuickAdd ? "quick-add" : "customize"}
                  aria-label={`${name}, ${formatMinor(item.priceMinor, locale)}, ${t("pos.item.add")}`}
                  className={cn(
                    "pos-tile focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50",
                    largeControls && "p-0.5",
                  )}
                >
                  {/* No placeholder for items without an image: only render the
                      media area when an image URL was set on the menu item. */}
                  {item.imageUrl ? (
                    <div
                      className={cn(
                        "theme-readable-media relative shrink-0 overflow-hidden bg-surface",
                        largeControls ? "h-20" : "h-12",
                      )}
                    >
                      {/* Menu images come from the configured backend; plain img avoids remote loader config. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl}
                        alt={name}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                      <div data-theme-media-content className="absolute left-2 top-2 z-10 flex flex-wrap gap-1">
                        {item.isBestseller && (
                          <span className="status-badge status-warning px-1.5 py-0 text-micro">
                            {t("pos.best")}
                          </span>
                        )}
                        {!item.available && (
                          <span className="status-badge status-danger px-1.5 py-0 text-micro">
                            {t("pos.item.unavailable")}
                          </span>
                        )}
                      </div>
                      {count > 0 && (
                        <span className="status-badge status-success absolute right-2 top-2 z-10 min-w-6 justify-center px-1.5 py-0 tabular-nums">
                          {count}
                        </span>
                      )}
                    </div>
                  ) : null}

                  <div className={cn("flex flex-1 flex-col gap-0.5", largeControls ? "p-2" : "p-1.5")}>
                    {!item.imageUrl && (item.isBestseller || !item.available || count > 0) ? (
                      <div className="flex flex-wrap gap-1">
                        {item.isBestseller && (
                          <span className="status-badge status-warning px-1.5 py-0 text-micro">
                            {t("pos.best")}
                          </span>
                        )}
                        {!item.available && (
                          <span className="status-badge status-danger px-1.5 py-0 text-micro">
                            {t("pos.item.unavailable")}
                          </span>
                        )}
                        {count > 0 && (
                          <span className="status-badge status-success min-w-6 justify-center px-1.5 py-0 tabular-nums">
                            {count}
                          </span>
                        )}
                      </div>
                    ) : null}
                    <div className="flex items-start gap-1.5">
                      <span
                        className={cn(
                          "mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-xs border-[length:var(--border-width-strong)]",
                          item.isVeg ? "border-success text-success" : "border-danger text-danger",
                        )}
                        aria-label={item.isVeg ? t("pos.item.veg") : t("pos.item.nonVeg")}
                      >
                        <span className="size-1 rounded-full bg-current" />
                      </span>
                      <h3
                        title={name}
                        className={cn(
                          "line-clamp-2 min-w-0 font-semibold leading-tight text-foreground",
                          largeControls ? "text-xs" : "text-[11px]",
                        )}
                      >
                        {name}
                      </h3>
                    </div>
                    {item.description && (
                      <p className="line-clamp-1 text-[10px] leading-snug text-muted">
                        {item.description}
                      </p>
                    )}
                    <div className="mt-auto flex items-end justify-between gap-2 pt-1">
                      <strong
                        className={cn(
                          "font-semibold tabular-nums text-foreground",
                          largeControls ? "text-sm" : "text-xs",
                        )}
                      >
                        {formatMinor(item.priceMinor, locale)}
                      </strong>
                      <span
                        aria-hidden
                        className={cn(
                          "grid shrink-0 place-items-center rounded-[var(--radius-sm)] bg-primary text-primary-contrast",
                          largeControls ? "size-9" : "size-7",
                        )}
                      >
                        <Plus size={largeControls ? 18 : 16} aria-hidden />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
