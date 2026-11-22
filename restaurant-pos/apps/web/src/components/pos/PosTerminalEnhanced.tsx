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
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CircleDot, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import api from "@/lib/api";
import { cn } from "@/lib/cn";
import { enqueue, syncQueue } from "@/lib/offlineQueue";
import { useApiErrorMessage } from "@/hooks/useApiErrorMessage";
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

interface BranchOption {
  id: string;
  name: string;
}

type OrderDraft = Extract<ReturnType<typeof buildOrderDraft>, { ok: true }>;

interface SubmitVariables {
  draft: OrderDraft;
  heldDraft: HeldOrderDraft | null;
}

export default function PosTerminalEnhanced() {
  const t = useTranslations();
  const locale = useLocale();
  const apiError = useApiErrorMessage();
  const queryClient = useQueryClient();
  const branchId = useAuthStore((state) => state.user?.branchId);
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: async () => (await api.get<BranchOption[]>("/branches")).data,
    enabled: !branchId,
  });
  // Super Admin accounts may have no branch assignment. Never send a placeholder
  // branch id: it violates the order foreign key and returns a 500.
  const resolvedBranchId = branchId ?? branches.data?.[0]?.id;
  const cart = useCartStore();
  const layoutMode = usePosLayoutStore((state) => state.mode);
  const hydrateLayout = usePosLayoutStore((state) => state.hydrate);
  const largeControls = layoutMode === "touch";

  const { categories, menuItems, floors, customers, taxRule } = usePosData(branchId);
  const dataError = categories.isError || menuItems.isError || floors.isError || customers.isError;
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
      const message = error.message ?? "";
      notify(message.startsWith("validation.") ? t(message) : apiError(error), "error");
    },
    onSettled: () => {
      submittingRef.current = false;
    },
  });

  const submitOrder = () => {
    if (submittingRef.current) return;
    if (!resolvedBranchId) {
      notify(t("validation.branch.required", { defaultValue: "Select a branch before placing an order" }), "error");
      return;
    }
    const idempotencyKey =
      activeDraft?.idempotencyKey ?? cart.idempotencyKey ?? globalThis.crypto.randomUUID();
    // Persist before submitting so a lost response or page reload cannot
    // generate a second key for the same order attempt.
    cart.setIdempotencyKey(idempotencyKey);
    const draft = buildOrderDraft({
      branchId: resolvedBranchId,
      orderType: cart.orderType,
      lines: cart.lines,
      tableId: cart.tableId,
      customerId: cart.customerId,
      notes: cart.notes,
      charges: cart.charges,
      serviceTaxRule: taxRule,
      idempotencyKey,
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
      idempotencyKey: cart.idempotencyKey,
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
      <header className="pos-header p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[var(--radius-md)] border border-sidebar-border bg-sidebar-active text-sidebar-foreground">
            <UtensilsCrossed size={18} aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-lg font-semibold tracking-tight">{t("pos.title")}</h1>
              <span className="status-badge status-success gap-1.5 px-2 py-0.5 text-micro font-semibold uppercase tracking-wide">
                <CircleDot size={12} aria-hidden /> {t("common.states.online")}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-sidebar-muted">{t("app.tagline")}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden min-w-[var(--layout-pos-badge-min-width-sm)] flex-col items-end rounded-[var(--radius-md)] border border-sidebar-border bg-sidebar-active px-3 py-1.5 lg:flex">
            <strong className="text-base font-semibold tabular-nums text-sidebar-foreground">{activeCount}</strong>
            <span className="text-micro font-semibold uppercase tracking-wide text-sidebar-muted">
              {t("common.labels.items")}
            </span>
          </div>
          <div className="hidden min-w-[var(--layout-pos-badge-min-width-lg)] flex-col items-end rounded-[var(--radius-md)] border border-sidebar-border bg-sidebar-active px-3 py-1.5 lg:flex">
            <strong className="text-base font-semibold tabular-nums text-sidebar-foreground">
              {formatMinor(totals?.totalMinor ?? 0, locale)}
            </strong>
            <span className="text-micro font-semibold uppercase tracking-wide text-sidebar-muted">
              {t("pos.cart.grandTotal")}
            </span>
          </div>
          <Link
            href="/"
            aria-label={t("nav.dashboard")}
            title={t("nav.dashboard")}
            className="btn-secondary h-10 border-sidebar-border bg-sidebar-active text-sidebar-foreground hover:bg-sidebar-active/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <ArrowLeft size={16} aria-hidden />
            <span className="hidden sm:inline">{t("nav.dashboard")}</span>
          </Link>
          <TouchLayoutToggle />
          <button
            type="button"
            className="btn-secondary h-10 border-sidebar-border bg-sidebar-active text-sidebar-foreground hover:bg-sidebar-active/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 lg:hidden"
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
          "grid min-h-0 flex-1 gap-3",
          largeControls
            ? "grid-cols-1 xl:grid-cols-[minmax(0,1fr)_var(--layout-pos-cart-width-lg)]"
            : "grid-cols-1 lg:grid-cols-[minmax(0,1fr)_var(--layout-pos-cart-width-sm)] xl:grid-cols-[minmax(0,1fr)_var(--layout-pos-cart-width-md)]",
        )}
      >
        <div
          className={cn(
            "flex min-h-0 flex-col gap-3",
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
            error={dataError}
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
