"use client";

import {
  buildOrderDraft,
  formatMinor,
  normalizeMenu,
  tryCartTotals,
  type PosMenuItemView,
} from "@restaurant-pos/pos-core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleDot, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import api from "@/lib/api";
import { enqueue, syncQueue } from "@/lib/offlineQueue";
import { usePosData } from "@/hooks/usePosData";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import CartPanel from "./CartPanel";
import ItemCustomizer from "./ItemCustomizer";
import MenuBrowser from "./MenuBrowser";
import { Toast, type ToastMessage } from "./ui";

interface BackendOrderResponse {
  id: string;
  orderNumber: string;
}

type OrderDraft = Extract<ReturnType<typeof buildOrderDraft>, { ok: true }>;

export default function PosTerminal() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const branchId = useAuthStore((state) => state.user?.branchId);
  const cart = useCartStore();

  const { categories, menuItems, floors, customers, taxRule } = usePosData(branchId);
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [search, setSearch] = useState("");
  const [customizing, setCustomizing] = useState<PosMenuItemView | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [mobileView, setMobileView] = useState<"menu" | "cart">("menu");

  const hydrate = useCartStore((state) => state.hydrate);
  const setTaxRule = useCartStore((state) => state.setTaxRule);
  useEffect(() => hydrate(), [hydrate]);
  useEffect(() => setTaxRule(taxRule), [setTaxRule, taxRule]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const sync = () =>
      void syncQueue((body, idempotencyKey) =>
        api.post("/orders", body, { headers: { "Idempotency-Key": idempotencyKey } }),
      );
    window.addEventListener("online", sync);
    sync();
    return () => window.removeEventListener("online", sync);
  }, []);

  const notify = (text: string, tone: ToastMessage["tone"] = "info") =>
    setToast({ id: Date.now(), tone, text });

  const items = useMemo(() => {
    const normalized = normalizeMenu(menuItems.data ?? [], taxRule);
    const byCategory = categoryId
      ? normalized.filter((item) => item.categoryId === categoryId)
      : normalized;
    const query = search.trim().toLowerCase();
    if (!query) return byCategory;
    return byCategory.filter((item) =>
      `${item.name} ${item.nameTa ?? ""} ${item.description ?? ""}`.toLowerCase().includes(query),
    );
  }, [menuItems.data, categoryId, search, taxRule]);

  const cartCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const line of cart.lines) counts[line.menuItemId] = (counts[line.menuItemId] ?? 0) + line.quantity;
    return counts;
  }, [cart.lines]);

  const totals = useMemo(
    () => tryCartTotals(cart.lines, cart.charges, taxRule),
    [cart.lines, cart.charges, taxRule],
  );

  const placeOrder = useMutation({
    mutationFn: async (draft: OrderDraft) => {
      const response = await api.post<BackendOrderResponse>("/orders", draft.body, {
        headers: { "Idempotency-Key": draft.idempotencyKey },
      });
      return response.data;
    },
    onSuccess: (response) => {
      cart.clear();
      notify(t("pos.messages.orderPlaced") + ` · ${response.orderNumber}`, "success");
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error: Error, draft) => {
      if (!navigator.onLine) {
        // Reuse the same key so a retry can never create a duplicate order.
        enqueue({ body: draft.body, idempotencyKey: draft.idempotencyKey });
        cart.clear();
        notify(t("pos.messages.offlineQueued"), "info");
        return;
      }
      const message = error.message;
      notify(message.startsWith("validation.") ? t(message) : message, "error");
    },
  });

  const submitOrder = () => {
    const draft = buildOrderDraft({
      branchId: branchId ?? "default",
      orderType: cart.orderType,
      lines: cart.lines,
      tableId: cart.tableId,
      customerId: cart.customerId,
      notes: cart.notes,
      charges: cart.charges,
      serviceTaxRule: taxRule,
    });
    if (!draft.ok) {
      notify(t(draft.message), "error");
      return;
    }
    placeOrder.mutate(draft);
  };

  const activeCount = cart.lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 text-foreground">
      <header className="relative flex shrink-0 flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl border border-forest-deep/20 bg-[linear-gradient(115deg,#14362b_0%,#1f4d3d_48%,#94553a_130%)] p-5 text-ivory shadow-lift">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-32 size-80 rounded-full border border-ivory/10"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-40 left-1/4 size-72 rounded-full border border-ivory/5"
        />
        <div className="relative flex min-w-0 items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-ivory/20 bg-ivory/10 shadow-card backdrop-blur">
            <UtensilsCrossed size={21} aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-xl font-extrabold tracking-tight">{t("pos.title")}</h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-[#a7f3d0]">
                <CircleDot size={10} aria-hidden /> Live
              </span>
            </div>
            <p className="mt-1 text-xs text-ivory/65">{t("app.tagline")}</p>
          </div>
        </div>

        <div className="relative flex items-center gap-2">
          <div className="hidden min-w-[5.5rem] flex-col items-end rounded-2xl border border-ivory/15 bg-ivory/10 px-4 py-2 backdrop-blur sm:flex">
            <strong className="text-base font-extrabold tabular-nums text-ivory">{activeCount}</strong>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-ivory/60">
              {t("common.labels.items")}
            </span>
          </div>
          <div className="hidden min-w-[7rem] flex-col items-end rounded-2xl border border-ivory/15 bg-ivory/10 px-4 py-2 backdrop-blur sm:flex">
            <strong className="text-base font-extrabold tabular-nums text-ivory">
              {formatMinor(totals?.totalMinor ?? 0, locale)}
            </strong>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-ivory/60">
              {t("pos.cart.grandTotal")}
            </span>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-ivory/25 bg-ivory/15 px-3 py-2.5 text-xs font-bold text-ivory transition hover:bg-ivory/25 lg:hidden"
            onClick={() => setMobileView((view) => (view === "menu" ? "cart" : "menu"))}
          >
            {mobileView === "menu" ? (
              <><ShoppingBag size={16} aria-hidden /> {t("pos.cart.title")} ({activeCount})</>
            ) : (
              <><UtensilsCrossed size={16} aria-hidden /> {t("pos.allItems")}</>
            )}
          </button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_23rem] xl:grid-cols-[minmax(0,1fr)_25rem]">
        <MenuBrowser
          className={cn(
            "min-h-0",
            mobileView === "cart" ? "hidden lg:flex" : "flex",
          )}
          items={items}
          categories={categories.data ?? []}
          categoryId={categoryId}
          onCategoryChange={setCategoryId}
          search={search}
          onSearchChange={setSearch}
          loading={menuItems.isLoading}
          onSelect={setCustomizing}
          cartCounts={cartCounts}
        />
        <CartPanel
          className={cn(
            "min-h-0",
            mobileView === "menu" ? "hidden lg:flex" : "flex",
          )}
          locale={locale}
          floors={floors.data ?? []}
          customers={customers.data ?? []}
          totals={totals}
          placing={placeOrder.isPending}
          onPlaceOrder={submitOrder}
          onNotify={notify}
        />
      </div>

      <ItemCustomizer
        key={customizing?.id ?? "none"}
        item={customizing}
        locale={locale}
        onClose={() => setCustomizing(null)}
        onAdd={(line) => cart.addLine(line)}
      />
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
