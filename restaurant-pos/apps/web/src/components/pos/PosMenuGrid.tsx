"use client";

import { formatMinor, localizedItemName, type PosMenuItemView } from "@restaurant-pos/pos-core";
import { LoaderCircle, Plus, Search, Sparkles, UtensilsCrossed, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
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
  onSelect: (item: PosMenuItemView) => void;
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
  onSelect,
  cartCounts,
  largeControls = false,
  className,
}: PosMenuGridProps) {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <section
      aria-label={t("pos.title")}
      className={cn(
        "min-w-0 flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-card",
        className,
      )}
    >
      <div className="shrink-0 space-y-3 border-b border-line bg-gradient-to-b from-card to-surface p-4">
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card px-4 text-muted shadow-inner transition focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
          <Search size={largeControls ? 22 : 17} aria-hidden />
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t("pos.searchPlaceholder")}
            aria-label={t("pos.searchPlaceholder")}
            className={cn(
              "min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted",
              largeControls ? "min-h-14 text-base" : "h-11 text-sm",
            )}
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label={t("common.actions.close")}
              className="grid size-9 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            >
              <X size={18} aria-hidden />
            </button>
          )}
        </div>

        <div
          className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label={t("pos.categories")}
        >
          <button
            type="button"
            role="tab"
            aria-selected={!categoryId}
            className={cn(
              "whitespace-nowrap rounded-xl border font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20",
              largeControls ? "min-h-14 px-5 text-base" : "px-4 py-2 text-xs",
              !categoryId
                ? "border-transparent bg-primary text-primary-contrast shadow-card"
                : "border-line bg-card text-muted hover:text-foreground",
            )}
            onClick={() => onCategoryChange(undefined)}
          >
            {t("pos.all")}
          </button>
          {categories.map((category) => {
            const active = categoryId === category.id;
            return (
              <button
                type="button"
                role="tab"
                key={category.id}
                aria-selected={active}
                className={cn(
                  "whitespace-nowrap rounded-xl border font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20",
                  largeControls ? "min-h-14 px-5 text-base" : "px-4 py-2 text-xs",
                  active
                    ? "border-transparent bg-primary text-primary-contrast shadow-card"
                    : "border-line bg-card text-muted hover:text-foreground",
                )}
                onClick={() => onCategoryChange(category.id)}
              >
                {locale.startsWith("ta") && category.nameTa ? category.nameTa : category.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto bg-background p-4 sm:p-5">
        {loading ? (
          <div
            className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-card text-muted"
            role="status"
            aria-label={t("common.states.loading")}
          >
            <span className="rounded-2xl bg-primary/10 p-3 text-primary">
              <LoaderCircle className="animate-spin" size={26} aria-hidden />
            </span>
            <span className="text-sm font-semibold">{t("common.states.loading")}</span>
          </div>
        ) : items.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-card p-6 text-center text-muted">
            <span className="rounded-2xl bg-primary/10 p-3 text-primary">
              <UtensilsCrossed size={26} aria-hidden />
            </span>
            <p className="text-sm font-semibold">{t("common.states.noResults")}</p>
          </div>
        ) : (
          <div
            className={cn(
              "grid gap-3 sm:gap-4",
              largeControls
                ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
                : "grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]",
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
                  onClick={() => onSelect(item)}
                  className={cn(
                    "group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-card text-left shadow-sm transition duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30",
                    "hover:-translate-y-1 hover:border-primary/40 hover:shadow-lift active:translate-y-0 active:scale-[0.99]",
                    "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-sm",
                  )}
                  aria-label={`${name} — ${formatMinor(item.priceMinor, locale)}`}
                >
                  <div
                    className={cn(
                      "relative shrink-0 overflow-hidden bg-gradient-to-br from-[#e7eee5] to-[#f2ddcb] dark:from-forest/40 dark:to-terracotta/20",
                      largeControls ? "h-44" : "h-32",
                    )}
                  >
                    {item.imageUrl ? (
                      // Menu images come from the configured backend; plain img avoids remote loader config.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={name}
                        loading="lazy"
                        className="size-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="grid size-full place-items-center text-primary/60" aria-hidden>
                        <UtensilsCrossed size={largeControls ? 36 : 26} />
                      </span>
                    )}
                    <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-1.5">
                      {item.isBestseller && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2 py-1 text-[10px] font-extrabold text-white shadow-card">
                          <Sparkles size={11} aria-hidden /> {t("pos.best")}
                        </span>
                      )}
                      {!item.available && (
                        <span className="rounded-full bg-charcoal/85 px-2 py-1 text-[10px] font-extrabold text-ivory">
                          {t("pos.item.unavailable")}
                        </span>
                      )}
                    </div>
                    {count > 0 && (
                      <span className="absolute right-3 top-3 z-10 grid min-w-7 place-items-center rounded-full border-2 border-ivory bg-success px-1.5 py-0.5 text-xs font-extrabold tabular-nums text-white shadow-card">
                        {count}
                      </span>
                    )}
                  </div>

                  <div className={cn("flex flex-1 flex-col gap-2", largeControls ? "p-5" : "p-4")}>
                    <div className="flex items-start gap-2">
                      <span
                        className={cn(
                          "mt-0.5 grid size-4 shrink-0 place-items-center rounded-[4px] border-[1.5px]",
                          item.isVeg ? "border-success text-success" : "border-danger text-danger",
                        )}
                        aria-label={item.isVeg ? t("pos.item.veg") : t("pos.item.nonVeg")}
                      >
                        <span className="size-1.5 rounded-full bg-current" />
                      </span>
                      <h3 title={name} className="line-clamp-2 text-sm font-bold leading-tight tracking-tight">
                        {name}
                      </h3>
                    </div>
                    {item.description && (
                      <p className="line-clamp-2 text-xs leading-snug text-muted">{item.description}</p>
                    )}
                    <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                      <strong
                        className={cn(
                          "font-extrabold tracking-tight tabular-nums text-foreground",
                          largeControls ? "text-xl" : "text-lg",
                        )}
                      >
                        {formatMinor(item.priceMinor, locale)}
                      </strong>
                      <span
                        aria-hidden
                        className={cn(
                          "grid shrink-0 place-items-center rounded-xl bg-primary text-primary-contrast shadow-card transition duration-200 group-hover:rotate-90 group-hover:scale-105",
                          largeControls ? "size-12" : "size-9",
                        )}
                      >
                        <Plus size={largeControls ? 22 : 17} />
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
