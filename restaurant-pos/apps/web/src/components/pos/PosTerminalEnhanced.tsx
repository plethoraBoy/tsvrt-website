"use client";

import {
  buildOrderDraft,
  formatMinor,
  localizedItemName,
  normalizeMenu,
  tryCartTotals,
  type PosCartLine,
  type PosMenuItemView,
} from "@restaurant-pos/pos-core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleDot, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "@/lib/api";
import { cn } from "@/lib/cn";
import { enqueue, syncQueue } from "@/lib/offlineQueue";
import {
  createHeldDraft,
  deleteHeldDraft,
  listHeldDrafts,
  updateHeldDraft,
  type HeldOrderDraft,
} from "@/lib/pos/heldDrafts";
import { usePosLayoutStore } from "@/lib/pos/layoutStore";
import { usePosData } from "@/hooks/usePosData";
import { useAuthStore } from "@/store/authStore";
import { useCartStore, type PosCartSnapshot } from "@/store/cartStore";
import CustomizationEditor from "./CustomizationEditor";
import HeldDraftsPanel from "./HeldDraftsPanel";
import PosCartPanel from "./PosCartPanel";
import PosMenuGrid from "./PosMenuGrid";
import PosToast, { type PosToastMessage, type PosToastTone } from "./PosToast";
import { PosTouchLayoutFrame, TouchLayoutToggle } from "./PosTouchLayout";

interface BackendOrderResponse {
  id: string;
  orderNumber: string;
}

type OrderDraft = Extract<ReturnType<typeof buildOrderDraft>, { ok: true }>;

interface SubmitVariables {
  draft: OrderDraft;
  heldDraft: HeldOrderDraft | null;
}

export default function PosTerminalEnhanced() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const branchId = useAuthStore((state) => state.user?.branchId);
  const cart = useCartStore();
  const layoutMode = usePosLayoutStore((state) => state.mode);
  const hydrateLayout = usePosLayoutStore((state) => state.hydrate);
  const largeControls = layoutMode === "touch";

  const { categories, menuItems, floors, customers, taxRule } = usePosData(branchId);
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [search, setSearch] = useState("");
  const [customizing, setCustomizing] = useState<PosMenuItemView | null>(null);
  const [mobileView, setMobileView] = useState<"menu" | "cart">("menu");
  const [toast, setToast] = useState<PosToastMessage | null>(null);
  const [heldDrafts, setHeldDrafts] = useState<HeldOrderDraft[]>([]);
  const [activeDraft, setActiveDraft] = useState<HeldOrderDraft | null>(null);
  const submittingRef = useRef(false);

  const hydrate = useCartStore((state) => state.hydrate);
  const setTaxRule = useCartStore((state) => state.setTaxRule);

  const notify = useCallback((text: string, tone: PosToastTone = "info") => {
    setToast({ id: Date.now(), tone, text });
  }, []);

  const refreshDrafts = useCallback(async () => {
    try {
      setHeldDrafts(await listHeldDrafts());
    } catch {
      setHeldDrafts([]);
    }
  }, []);

  const closeCustomizer = useCallback(() => setCustomizing(null), []);

  useEffect(() => {
    hydrate();
    hydrateLayout();
    let active = true;
    listHeldDrafts()
      .then((drafts) => {
        if (active) setHeldDrafts(drafts);
      })
      .catch(() => {
        if (active) setHeldDrafts([]);
      });
    return () => {
      active = false;
    };
  }, [hydrate, hydrateLayout]);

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

  const activeCount = cart.lines.reduce((sum, line) => sum + line.quantity, 0);
  const activeDraftLabel = useMemo(() => {
    const firstLine = activeDraft?.snapshot.lines[0];
    return firstLine ? localizedItemName(firstLine, locale) : undefined;
  }, [activeDraft, locale]);

  const placeOrder = useMutation({
    mutationFn: async ({ draft }: SubmitVariables) => {
      const response = await api.post<BackendOrderResponse>("/orders", draft.body, {
        headers: { "Idempotency-Key": draft.idempotencyKey },
      });
      return response.data;
    },
    onSuccess: async (response, variables) => {
      if (variables.heldDraft) {
        await deleteHeldDraft(variables.heldDraft.id).catch(() => undefined);
      }
      cart.clear();
      setActiveDraft(null);
      notify(t("pos.messages.orderPlaced") + ` · ${response.orderNumber}`, "success");
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await refreshDrafts();
    },
    onError: async (error: Error, variables) => {
      if (!navigator.onLine) {
        // The queue deduplicates by idempotency key, so retries cannot submit twice.
        enqueue({ body: variables.draft.body, idempotencyKey: variables.draft.idempotencyKey });
        if (variables.heldDraft) {
          await deleteHeldDraft(variables.heldDraft.id).catch(() => undefined);
        }
        cart.clear();
        setActiveDraft(null);
        notify(t("pos.messages.offlineQueued"), "info");
        await refreshDrafts();
        return;
      }
      const message = error.message;
      notify(message.startsWith("validation.") ? t(message) : message, "error");
    },
    onSettled: () => {
      submittingRef.current = false;
    },
  });

  const submitOrder = () => {
    if (submittingRef.current) return;
    const draft = buildOrderDraft({
      branchId: branchId ?? "default",
      orderType: cart.orderType,
      lines: cart.lines,
      tableId: cart.tableId,
      customerId: cart.customerId,
      notes: cart.notes,
      charges: cart.charges,
      serviceTaxRule: taxRule,
      idempotencyKey: activeDraft?.idempotencyKey,
    });
    if (!draft.ok) {
      notify(t(draft.message), "error");
      return;
    }
    submittingRef.current = true;
    placeOrder.mutate({ draft, heldDraft: activeDraft });
  };

  const handleHold = async () => {
    if (cart.lines.length === 0) return;
    const snapshot: PosCartSnapshot = {
      lines: cart.lines,
      notes: cart.notes,
      orderType: cart.orderType,
      tableId: cart.tableId,
      customerId: cart.customerId,
      customerName: cart.customerName,
      charges: cart.charges,
    };
    if (activeDraft) {
      const updated = await updateHeldDraft(activeDraft.id, {
        snapshot,
        status: "held",
      }).catch(() => undefined);
      if (!updated) await createHeldDraft({ snapshot });
    } else {
      await createHeldDraft({ snapshot });
    }
    cart.clear();
    setActiveDraft(null);
    notify(t("pos.messages.orderHeld"), "info");
    await refreshDrafts();
  };

  const handleResume = async (draft: HeldOrderDraft) => {
    const updated = await updateHeldDraft(draft.id, {
      status: "active",
      snapshot: draft.snapshot,
    }).catch(() => draft);
    const snapshot = draft.snapshot;
    cart.clear();
    cart.setOrderType(snapshot.orderType);
    if (snapshot.tableId) cart.setTableId(snapshot.tableId);
    if (snapshot.customerId) {
      cart.setCustomer({
        id: snapshot.customerId,
        name: snapshot.customerName ?? "",
      });
    } else {
      cart.setCustomer(undefined);
    }
    cart.setNotes(snapshot.notes);
    cart.setCharges(snapshot.charges);
    for (const line of snapshot.lines) cart.addLine(line);
    setActiveDraft(updated ?? draft);
    notify(t("pos.messages.orderResumed"), "info");
    await refreshDrafts();
  };

  const handleRemoveDraft = async (draft: HeldOrderDraft) => {
    await deleteHeldDraft(draft.id).catch(() => undefined);
    if (activeDraft?.id === draft.id) setActiveDraft(null);
    notify(t("pos.messages.draftRemoved", { defaultValue: "Draft removed" }), "info");
    await refreshDrafts();
  };

  const handleClear = async () => {
    cart.clear();
    if (activeDraft) {
      await deleteHeldDraft(activeDraft.id).catch(() => undefined);
      setActiveDraft(null);
      await refreshDrafts();
    }
    notify(t("pos.cart.clear"), "info");
  };

  const handleAddLine = (line: PosCartLine) => cart.addLine(line);

  return (
    <PosTouchLayoutFrame>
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
                <CircleDot size={10} aria-hidden /> {t("common.states.online")}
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
          <TouchLayoutToggle />
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-ivory/25 bg-ivory/15 px-3 py-2.5 text-xs font-bold text-ivory transition hover:bg-ivory/25 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ivory/30 lg:hidden"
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

      <div
        className={cn(
          "grid min-h-0 flex-1 gap-4",
          largeControls
            ? "grid-cols-1 xl:grid-cols-[minmax(0,1fr)_28rem]"
            : "grid-cols-1 lg:grid-cols-[minmax(0,1fr)_23rem] xl:grid-cols-[minmax(0,1fr)_25rem]",
        )}
      >
        <div
          className={cn(
            "flex min-h-0 flex-col gap-4",
            mobileView === "cart" ? "hidden lg:flex" : "flex",
          )}
        >
          <PosMenuGrid
            className="min-h-0 flex-1"
            items={items}
            categories={categories.data ?? []}
            categoryId={categoryId}
            onCategoryChange={setCategoryId}
            search={search}
            onSearchChange={setSearch}
            loading={menuItems.isLoading}
            onSelect={setCustomizing}
            cartCounts={cartCounts}
            largeControls={largeControls}
          />
          <HeldDraftsPanel
            className={cn(
              "shrink-0",
              largeControls ? "max-h-72" : "max-h-56",
              mobileView === "cart" && "hidden lg:flex",
            )}
            drafts={heldDrafts}
            locale={locale}
            largeControls={largeControls}
            onResume={(draft) => void handleResume(draft)}
            onRemove={(draft) => void handleRemoveDraft(draft)}
          />
        </div>
        <PosCartPanel
          className={cn("min-h-0", mobileView === "menu" ? "hidden lg:flex" : "flex")}
          locale={locale}
          floors={floors.data ?? []}
          customers={customers.data ?? []}
          totals={totals}
          placing={placeOrder.isPending}
          onPlaceOrder={submitOrder}
          onHold={() => void handleHold()}
          onClear={() => void handleClear()}
          largeControls={largeControls}
          activeDraftLabel={activeDraftLabel}
        />
      </div>

      <CustomizationEditor
        key={customizing?.id ?? "none"}
        item={customizing}
        locale={locale}
        largeControls={largeControls}
        onClose={closeCustomizer}
        onAdd={handleAddLine}
      />
      <PosToast message={toast} onDismiss={() => setToast(null)} />
    </PosTouchLayoutFrame>
  );
}
