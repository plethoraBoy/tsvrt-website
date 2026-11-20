import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import {
  buildCartLine,
  buildOrderDraft,
  formatMinor,
  lineTotalMinor,
  lineUnitMinor,
  minorToRupeeInput,
  normalizeMenuItem,
  parseRupeesToMinor,
  tryCartTotals,
} from "@restaurant-pos/pos-core";
import type {
  BuildOrderDraftResult,
  LooseMenuRecord,
  PosAddonView,
  PosItemSelection,
  PosMenuItemView,
} from "@restaurant-pos/pos-core";
import type { OrderType, TaxRule } from "@restaurant-pos/types";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  Check,
  CircleCheck,
  Clock,
  Minus,
  Plus,
  ReceiptText,
  RotateCcw,
  Save,
  Search,
  ShoppingCart,
  Trash2,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import api from "../lib/api";
import { enqueue } from "../lib/offlineQueue";
import { useAuthStore } from "../store/authStore";
import { DEFAULT_TAX_RULE, useCartStore } from "../store/cartStore";
import { DataState } from "../components/ui/PageStates";

interface CategoryRecord {
  id: string;
  name: string;
  nameTa?: string | null;
}

interface FloorTableRecord {
  id: string;
  number: string;
  capacity?: number | null;
  status?: string | null;
}

interface FloorRecord {
  id: string;
  name: string;
  tables?: FloorTableRecord[] | null;
}

interface CustomerRecord {
  id: string;
  name: string;
  phone?: string | null;
}

interface TaxConfigRecord {
  id?: string;
  active?: boolean | null;
  cgst?: number | string | null;
  sgst?: number | string | null;
  igst?: number | string | null;
  mode?: string | null;
  interState?: boolean | null;
}

type Banner = { kind: "success" | "error" | "offline"; text: string } | null;
type ValidDraft = Extract<BuildOrderDraftResult, { ok: true }>;

interface CustomizeModalProps {
  item: PosMenuItemView;
  onCancel: () => void;
  onConfirm: (selection: PosItemSelection) => void;
}

function CustomizeModal({ item, onCancel, onConfirm }: CustomizeModalProps) {
  const { t } = useTranslation();
  const [variantId, setVariantId] = useState<string | undefined>(
    () => item.variants.find((variant) => variant.available)?.id,
  );
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onCancel]);

  const selection: PosItemSelection = { variantId, addonIds, quantity, notes };
  const preview = buildCartLine(item, selection);
  const unitMinor = lineUnitMinor(preview);

  const toggleAddon = (addon: PosAddonView) => {
    setAddonIds((current) =>
      current.includes(addon.id)
        ? current.filter((id) => id !== addon.id)
        : [...current, addon.id],
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-overlay p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pos-customize-title"
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-card border border-line bg-card shadow-lift"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line p-5">
          <div className="min-w-0">
            <h2 id="pos-customize-title" className="text-lg font-semibold leading-tight text-foreground">
              {item.name}
            </h2>
            {item.description && (
              <p className="mt-1 text-sm text-muted">{item.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t("common.actions.cancel", { defaultValue: "Close" })}
            className="rounded-full p-1.5 text-muted transition hover:bg-surface hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          {item.variants.length > 0 && (
            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                {t("pos.variant", { defaultValue: "Variant" })}
              </h3>
              <div className="flex flex-wrap gap-2">
                {item.variants.map((variant) => {
                  const selected = variantId === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={!variant.available}
                      onClick={() => setVariantId(variant.id)}
                      aria-pressed={selected}
                      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
                        selected
                          ? "border-primary bg-primary text-primary-contrast shadow-card"
                          : "border-line bg-card text-foreground hover:border-primary hover:text-primary"
                      }`}
                    >
                      {selected && <Check size={13} />}
                      {variant.name}
                      {variant.priceDeltaMinor !== 0 && (
                        <span className="text-xs opacity-80">
                          ({variant.priceDeltaMinor > 0 ? "+" : ""}
                          {formatMinor(variant.priceDeltaMinor, "en")})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {item.addonGroups.map((group) => (
            <section key={group.id}>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {group.name}
                </h3>
                {group.required && (
                  <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent">
                    Required
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {group.addons.map((addon) => {
                  const selected = addonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      disabled={!addon.available}
                      onClick={() => toggleAddon(addon)}
                      aria-pressed={selected}
                      className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
                        selected
                          ? "border-primary bg-primary text-primary-contrast shadow-card"
                          : "border-line bg-card text-foreground hover:border-primary hover:text-primary"
                      }`}
                    >
                      {selected && <Check size={13} />}
                      {addon.name}
                      {addon.priceMinor > 0 && (
                        <span className="text-xs opacity-80">
                          (+{formatMinor(addon.priceMinor, "en")})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
              {t("pos.cart.itemNotes", { defaultValue: "Item notes" })}
            </h3>
            <input
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={t("pos.cart.itemNotes", { defaultValue: "e.g. less spicy" })}
              className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </section>
        </div>

        <div className="space-y-3 border-t border-line bg-surface/40 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium">
                {t("common.labels.quantity", { defaultValue: "Quantity" })}
              </span>
              <div className="flex items-center gap-2 rounded-full border border-line bg-card px-2 py-1">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  className="rounded-full p-1 text-muted transition hover:bg-surface hover:text-foreground"
                >
                  <Minus size={14} />
                </button>
                <span className="w-6 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((value) => value + 1)}
                  className="rounded-full p-1 text-muted transition hover:bg-surface hover:text-foreground"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted tabular-nums">
                {formatMinor(unitMinor, "en")} / each
              </div>
              <div className="text-lg font-bold text-primary tabular-nums">{formatMinor(unitMinor * quantity, "en")}</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
            >
              {t("common.actions.cancel", { defaultValue: "Cancel" })}
            </button>
            <button
              type="button"
              onClick={() => onConfirm(selection)}
              className="btn-primary flex-1 px-4 py-2.5 text-sm"
            >
              {t("pos.item.add", { defaultValue: "Add item" })}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function POSPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const branchId = useAuthStore((state) => state.user?.branchId);
  const branchName = useAuthStore((state) => state.user?.branchName);
  const cart = useCartStore();
  const setTaxRule = useCartStore((state) => state.setTaxRule);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [modalItem, setModalItem] = useState<PosMenuItemView | null>(null);
  const [customerSearch, setCustomerSearch] = useState("");
  const [banner, setBanner] = useState<Banner>(null);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get<CategoryRecord[]>("/categories")).data,
  });

  const {
    data: menuData,
    isPending: menuLoading,
    isError: menuError,
    refetch: refetchMenu,
  } = useQuery({
    queryKey: ["menuItems"],
    queryFn: async () => (await api.get<LooseMenuRecord[]>("/menu-items")).data,
  });

  const { data: floors } = useQuery({
    queryKey: ["floors", branchId],
    queryFn: async () =>
      (await api.get<FloorRecord[]>("/floors", { params: { branchId } })).data,
  });

  const { data: customers } = useQuery({
    queryKey: ["customers", customerSearch],
    enabled: customerSearch.trim().length > 0,
    queryFn: async () =>
      (await api.get<CustomerRecord[]>("/customers", {
        params: { search: customerSearch.trim() },
      })).data,
  });

  const { data: taxConfigs } = useQuery({
    queryKey: ["tax-configs"],
    queryFn: async () =>
      (await api.get<TaxConfigRecord[]>("/payments/tax-configs")).data,
  });

  const taxRule = useMemo<TaxRule>(() => {
    const config = taxConfigs?.find((entry) => entry.active !== false) ?? taxConfigs?.[0];
    if (!config) return { ...DEFAULT_TAX_RULE };
    const rate = (value: number | string | null | undefined, fallback: number) => {
      const parsed = Number(value ?? NaN);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
    };
    return {
      cgstRate: rate(config.cgst, DEFAULT_TAX_RULE.cgstRate),
      sgstRate: rate(config.sgst, DEFAULT_TAX_RULE.sgstRate),
      igstRate: rate(config.igst, DEFAULT_TAX_RULE.igstRate),
      mode: config.mode === "INCLUSIVE" ? "INCLUSIVE" : "EXCLUSIVE",
      interState: config.interState === true,
    };
  }, [taxConfigs]);

  useEffect(() => {
    setTaxRule(taxRule);
  }, [setTaxRule, taxRule]);

  const menuItems = useMemo(
    () =>
      (menuData ?? [])
        .filter((record) => typeof record?.id === "string" && typeof record?.name === "string")
        .map((record) => normalizeMenuItem(record, taxRule)),
    [menuData, taxRule],
  );

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return menuItems.filter(
      (item) =>
        (!categoryId || item.categoryId === categoryId) &&
        (!query ||
          item.name.toLowerCase().includes(query) ||
          (item.nameTa ?? "").toLowerCase().includes(query)),
    );
  }, [menuItems, categoryId, search]);

  const matchingCustomers = useMemo(() => {
    const query = customerSearch.trim().toLowerCase();
    return (customers ?? []).filter(
      (customer) =>
        customer.name.toLowerCase().includes(query) ||
        (customer.phone ?? "").toLowerCase().includes(query),
    );
  }, [customers, customerSearch]);

  const tables = useMemo(
    () => (floors ?? []).flatMap((floor) => floor.tables ?? []),
    [floors],
  );

  const totals = useMemo(
    () => tryCartTotals(cart.lines, cart.charges, taxRule),
    [cart.lines, cart.charges, taxRule],
  );

  const orderTypeOptions = [
    { value: "DINE_IN" as OrderType, label: t("pos.orderTypes.dineIn", { defaultValue: "Dine-in" }) },
    { value: "TAKEAWAY" as OrderType, label: t("pos.orderTypes.takeaway", { defaultValue: "Takeaway" }) },
    { value: "PICKUP" as OrderType, label: t("pos.orderTypes.pickup", { defaultValue: "Pickup" }) },
    { value: "DELIVERY" as OrderType, label: t("pos.orderTypes.delivery", { defaultValue: "Delivery" }) },
    { value: "COUNTER" as OrderType, label: t("pos.orderTypes.counter", { defaultValue: "Counter" }) },
  ];

  const placeOrder = useMutation({
    mutationFn: async (draft: ValidDraft) => {
      await api.post("/orders", draft.body, {
        headers: { "Idempotency-Key": draft.idempotencyKey },
      });
    },
    onSuccess: () => {
      cart.clear();
      void qc.invalidateQueries({ queryKey: ["orders"] });
      setBanner({
        kind: "success",
        text: t("pos.messages.orderPlaced", { defaultValue: "Order placed successfully" }),
      });
    },
    onError: (error: Error, draft) => {
      if (!navigator.onLine) {
        enqueue({ body: draft.body, idempotencyKey: draft.idempotencyKey });
        cart.clear();
        setBanner({
          kind: "offline",
          text: t("pos.messages.offlineQueued", { defaultValue: "Offline — order queued for sync" }),
        });
        return;
      }
      const serverMessage = (error as AxiosError<{ message?: string }>).response?.data?.message;
      setBanner({
        kind: "error",
        text:
          serverMessage ??
          t("pos.messages.orderFailed", { defaultValue: "Could not place the order" }),
      });
    },
  });

  const submitOrder = () => {
    const result = buildOrderDraft({
      branchId: branchId ?? "",
      orderType: cart.orderType,
      lines: cart.lines,
      tableId: cart.tableId,
      customerId: cart.customerId,
      notes: cart.notes,
      charges: cart.charges,
      serviceTaxRule: taxRule,
    });
    if (!result.ok) {
      setBanner({ kind: "error", text: t(result.message) });
      return;
    }
    setBanner(null);
    placeOrder.mutate(result);
  };

  const handleHold = () => {
    if (cart.hold()) {
      setBanner({
        kind: "success",
        text: t("pos.messages.orderHeld", { defaultValue: "Cart held for later" }),
      });
    }
  };

  const handleResume = () => {
    if (cart.resume()) {
      setBanner({
        kind: "success",
        text: t("pos.messages.orderResumed", { defaultValue: "Held cart resumed" }),
      });
    }
  };

  const renderBanner = () => {
    if (!banner) return null;
    const Icon =
      banner.kind === "success" ? CircleCheck : banner.kind === "offline" ? WifiOff : AlertCircle;
    const tone =
      banner.kind === "success"
        ? "border-success/30 bg-success/10 text-success"
        : banner.kind === "offline"
          ? "border-warning/30 bg-warning/10 text-warning"
          : "border-danger/30 bg-danger/10 text-danger";
    return (
      <div
        role={banner.kind === "error" ? "alert" : "status"}
        className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${tone}`}
      >
        <Icon size={15} className="mt-0.5 shrink-0" />
        <span className="flex-1 leading-snug">{banner.text}</span>
        <button
          type="button"
          aria-label={t("common.actions.close", { defaultValue: "Dismiss" })}
          onClick={() => setBanner(null)}
          className="rounded p-0.5 transition hover:bg-card/60"
        >
          <X size={14} />
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4 lg:h-[calc(100vh-8rem)] lg:min-h-[36rem]">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {t("nav.pos", { defaultValue: "POS Terminal" })}
          </h1>
          <p className="mt-0.5 text-sm text-muted">{branchName ?? "Counter"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1.5 font-medium shadow-card">
            <span
              className={`h-2 w-2 rounded-full ${navigator.onLine ? "bg-success" : "bg-warning"}`}
              aria-hidden="true"
            />
            {navigator.onLine ? "Online" : "Offline"}
          </span>
          <span className="rounded-full border border-line bg-surface px-3 py-1.5 font-medium tabular-nums">
            {visibleItems.length} {t("common.labels.items", { defaultValue: "items" })}
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
        {/* Menu browser */}
        <section className="flex min-h-[26rem] min-w-0 flex-1 flex-col overflow-hidden rounded-card border border-line bg-card shadow-card lg:min-h-0">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="sticky top-0 z-10 space-y-3 border-b border-line bg-card/95 p-3 backdrop-blur-xl">
              <div className="relative">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("pos.searchPlaceholder", { defaultValue: "Search menu..." })}
                  aria-label={t("pos.searchPlaceholder", { defaultValue: "Search menu..." })}
                  className="w-full rounded-xl border border-line bg-surface py-2 pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setCategoryId(undefined)}
                  aria-pressed={!categoryId}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    !categoryId
                      ? "border-primary bg-primary text-primary-contrast shadow-card"
                      : "border-line bg-surface text-muted hover:border-primary hover:text-primary"
                  }`}
                >
                  {t("pos.all", { defaultValue: "All" })}
                </button>
                {(categories ?? []).map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setCategoryId(category.id)}
                    aria-pressed={categoryId === category.id}
                    className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      categoryId === category.id
                        ? "border-primary bg-primary text-primary-contrast shadow-card"
                        : "border-line bg-surface text-muted hover:border-primary hover:text-primary"
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {visibleItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={!item.available}
                  onClick={() => setModalItem(item)}
                  className={`group flex flex-col overflow-hidden rounded-2xl border bg-card text-left transition duration-200 ${
                    item.available
                      ? "border-line hover:-translate-y-0.5 hover:border-primary hover:shadow-lift"
                      : "cursor-not-allowed border-line opacity-50"
                  }`}
                >
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-24 w-full object-cover"
                      loading="lazy"
                    />
                  )}
                  <div className="flex flex-1 flex-col gap-1 p-3">
                    <div className="flex min-h-4 items-center gap-1.5">
                      <span
                        title={item.isVeg ? t("pos.item.veg", { defaultValue: "Veg" }) : t("pos.item.nonVeg", { defaultValue: "Non-veg" })}
                        className={`flex h-3.5 w-3.5 items-center justify-center rounded-[2px] border-2 ${
                          item.isVeg ? "border-success" : "border-danger"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${item.isVeg ? "bg-success" : "bg-danger"}`}
                        />
                      </span>
                      {item.isBestseller && (
                        <span className="rounded-full bg-gold/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gold">
                          {t("pos.item.bestseller", { defaultValue: t("pos.best", { defaultValue: "Best" }) })}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-semibold leading-snug text-foreground">{item.name}</div>
                    {item.description && (
                      <div className="line-clamp-1 text-xs text-muted">{item.description}</div>
                    )}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <span className="font-bold text-primary tabular-nums">{formatMinor(item.priceMinor, "en")}</span>
                      {item.available && (
                        <span className="rounded-full bg-accent/10 p-1.5 text-accent transition group-hover:bg-primary group-hover:text-primary-contrast">
                          <Plus size={13} />
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
              <div className="col-span-full">
                <DataState
                  loading={menuLoading}
                  error={menuError}
                  empty={!menuLoading && !menuError && visibleItems.length === 0}
                  loadingLabel={t("common.states.loading", { defaultValue: "Loading…" })}
                  errorLabel={t("pos.messages.orderFailed", { defaultValue: "Could not load menu" })}
                  emptyLabel={t("common.states.noResults", { defaultValue: "Nothing found" })}
                  retryLabel={t("common.actions.confirm", { defaultValue: "Try again" })}
                  onRetry={() => void refetchMenu()}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Cart */}
        <aside className="flex min-h-[34rem] w-full flex-col overflow-hidden rounded-card border border-line bg-card shadow-card lg:h-full lg:w-[26rem] lg:min-h-0 xl:w-[28rem]">
          <div className="border-b border-line px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold text-foreground">
                <ShoppingCart size={18} className="text-primary" aria-hidden="true" />
                {t("pos.cart", { defaultValue: "Cart" })}
              </h2>
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-muted tabular-nums">
                {cart.lines.reduce((sum, line) => sum + line.quantity, 0)}
              </span>
            </div>
            {renderBanner()}
            {cart.held && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-accent">
                <Clock size={14} className="shrink-0" />
                <span className="flex-1">
                  {t("pos.messages.orderHeld", { defaultValue: "A cart is on hold" })}
                </span>
                <button
                  type="button"
                  onClick={handleResume}
                  className="font-semibold underline underline-offset-2 hover:text-primary"
                >
                  {t("pos.cart.resume", { defaultValue: "Resume" })}
                </button>
              </div>
            )}
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            <section>
              <div className="flex flex-wrap gap-1.5">
                {orderTypeOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => cart.setOrderType(option.value)}
                    aria-pressed={cart.orderType === option.value}
                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                      cart.orderType === option.value
                        ? "border-primary bg-primary text-primary-contrast shadow-card"
                        : "border-line bg-surface text-muted hover:border-primary hover:text-primary"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {cart.orderType === "DINE_IN" && (
                <label className="mt-3 block">
                  <span className="text-xs font-medium text-muted">
                    {t("common.labels.table", { defaultValue: "Table" })}
                  </span>
                  <select
                    value={cart.tableId ?? ""}
                    onChange={(event) => cart.setTableId(event.target.value || undefined)}
                    className="mt-1 w-full rounded-xl border border-line bg-surface px-2 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  >
                    <option value="">Select table</option>
                    {tables.map((table) => (
                      <option key={table.id} value={table.id}>
                        {t("common.labels.table", { defaultValue: "Table" })} {table.number}
                        {table.capacity ? ` (${table.capacity})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </section>

            <section className="rounded-2xl border border-line bg-surface/50 p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  <Users size={14} aria-hidden="true" />
                  {t("pos.cart.customer", { defaultValue: "Customer" })}
                </span>
                <button
                  type="button"
                  onClick={() => cart.setCustomer(undefined)}
                  className="text-xs font-semibold text-accent underline-offset-2 hover:text-primary hover:underline"
                >
                  {t("pos.cart.noCustomer", { defaultValue: "Walk-in" })}
                </button>
              </div>
              <div className="mt-2 text-sm font-semibold text-foreground">
                {cart.customerName ?? "Walk-in"}
              </div>
              <div className="relative mt-2">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  value={customerSearch}
                  onChange={(event) => setCustomerSearch(event.target.value)}
                  placeholder={t("pos.cart.searchCustomer", { defaultValue: "Search customer..." })}
                  aria-label={t("pos.cart.searchCustomer", { defaultValue: "Search customer..." })}
                  className="w-full rounded-xl border border-line bg-card py-1.5 pl-8 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>
              {customerSearch.trim().length > 0 && (
                <div className="mt-2 max-h-32 space-y-1 overflow-y-auto">
                  {matchingCustomers.map((customer) => (
                    <button
                      key={customer.id}
                      type="button"
                      onClick={() => {
                        cart.setCustomer({ id: customer.id, name: customer.name, phone: customer.phone });
                        setCustomerSearch("");
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm text-foreground transition hover:bg-card hover:text-primary"
                    >
                      <span>{customer.name}</span>
                      {customer.phone && <span className="text-xs text-muted tabular-nums">{customer.phone}</span>}
                    </button>
                  ))}
                  {matchingCustomers.length === 0 && (
                    <p className="py-2 text-center text-xs text-muted">
                      {t("common.states.noResults", { defaultValue: "No customer found" })}
                    </p>
                  )}
                </div>
              )}
            </section>

            <section className="space-y-2">
              {cart.lines.length === 0 && (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-surface/40 px-4 py-8 text-center">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-muted">
                    <ShoppingCart size={18} aria-hidden="true" />
                  </span>
                  <p className="text-sm font-medium text-foreground">
                    {t("pos.cart.empty", { defaultValue: "Add items to start an order" })}
                  </p>
                </div>
              )}
              {cart.lines.map((line) => (
                <div key={line.key} className="rounded-2xl border border-line bg-card p-2.5 transition hover:border-primary/40">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-foreground">{line.name}</div>
                      <div className="text-xs text-muted">
                        {[line.variantName, ...line.addonNames].filter(Boolean).join(" · ")}
                      </div>
                      {line.notes && (
                        <div className="mt-0.5 text-xs italic text-muted">{line.notes}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="Remove item"
                      onClick={() => cart.removeLine(line.key)}
                      className="rounded-lg p-1 text-danger transition hover:bg-danger/10"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-2 py-0.5">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => cart.changeQuantity(line.key, -1)}
                        className="rounded-full p-1 text-muted transition hover:bg-card hover:text-foreground"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-5 text-center text-sm font-semibold tabular-nums">{line.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => cart.changeQuantity(line.key, 1)}
                        className="rounded-full p-1 text-muted transition hover:bg-card hover:text-foreground"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-foreground tabular-nums">{formatMinor(lineTotalMinor(line), "en")}</span>
                  </div>
                </div>
              ))}
            </section>

            <section className="space-y-2 rounded-2xl border border-line bg-surface/50 p-3">
              {[
                {
                  label: t("pos.cart.discount", { defaultValue: "Discount" }),
                  value: minorToRupeeInput(cart.charges.orderDiscountMinor),
                  key: "orderDiscountMinor" as const,
                },
                {
                  label: t("pos.cart.serviceCharge", { defaultValue: "Service charge" }),
                  value: minorToRupeeInput(cart.charges.serviceChargeMinor),
                  key: "serviceChargeMinor" as const,
                },
                {
                  label: t("pos.cart.deliveryCharge", { defaultValue: "Delivery charge" }),
                  value: minorToRupeeInput(cart.charges.deliveryChargeMinor),
                  key: "deliveryChargeMinor" as const,
                },
              ].map((charge) => (
                <label key={charge.key} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted">{charge.label}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={charge.value}
                    onChange={(event) => cart.setCharge(charge.key, parseRupeesToMinor(event.target.value))}
                    aria-label={charge.label}
                    className="w-24 rounded-lg border border-line bg-card px-2 py-1 text-right text-sm text-foreground tabular-nums outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                </label>
              ))}
            </section>
          </div>

          <div className="space-y-3 border-t border-line bg-surface/40 p-4">
            <textarea
              value={cart.notes}
              onChange={(event) => cart.setNotes(event.target.value)}
              placeholder={t("pos.cart.itemNotes", { defaultValue: "Order notes" })}
              aria-label={t("pos.cart.itemNotes", { defaultValue: "Order notes" })}
              rows={2}
              className="w-full resize-none rounded-xl border border-line bg-card px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-primary/10"
            />

            {totals ? (
              <div className="space-y-1.5 text-sm tabular-nums">
                <div className="flex justify-between">
                  <span className="text-muted">{t("pos.cart.subtotal", { defaultValue: "Subtotal" })}</span>
                  <span className="text-foreground">{formatMinor(totals.subtotalMinor, "en")}</span>
                </div>
                {totals.discountMinor > 0 && (
                  <div className="flex justify-between text-success">
                    <span>{t("pos.cart.discount", { defaultValue: "Discount" })}</span>
                    <span>-{formatMinor(totals.discountMinor, "en")}</span>
                  </div>
                )}
                {totals.cgstMinor > 0 && (
                  <div className="flex justify-between text-muted">
                    <span>CGST</span>
                    <span>{formatMinor(totals.cgstMinor, "en")}</span>
                  </div>
                )}
                {totals.sgstMinor > 0 && (
                  <div className="flex justify-between text-muted">
                    <span>SGST</span>
                    <span>{formatMinor(totals.sgstMinor, "en")}</span>
                  </div>
                )}
                {totals.igstMinor > 0 && (
                  <div className="flex justify-between text-muted">
                    <span>IGST</span>
                    <span>{formatMinor(totals.igstMinor, "en")}</span>
                  </div>
                )}
                {totals.serviceChargeMinor > 0 && (
                  <div className="flex justify-between text-muted">
                    <span>{t("pos.cart.serviceCharge", { defaultValue: "Service charge" })}</span>
                    <span>{formatMinor(totals.serviceChargeMinor, "en")}</span>
                  </div>
                )}
                {totals.deliveryChargeMinor > 0 && (
                  <div className="flex justify-between text-muted">
                    <span>{t("pos.cart.deliveryCharge", { defaultValue: "Delivery charge" })}</span>
                    <span>{formatMinor(totals.deliveryChargeMinor, "en")}</span>
                  </div>
                )}
                <div className="flex items-baseline justify-between border-t border-line pt-2">
                  <span className="text-sm font-semibold text-foreground">
                    {t("pos.total", { defaultValue: "Total" })}
                  </span>
                  <span className="text-lg font-bold text-primary tabular-nums">
                    {formatMinor(totals.totalMinor, "en")}
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-line px-3 py-2 text-center text-xs text-muted">
                {t("pos.messages.validationFailed", { defaultValue: "Please check the order details" })}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleHold}
                disabled={cart.lines.length === 0}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-line bg-card px-2 py-2 text-xs font-semibold text-foreground transition hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-50"
              >
                <Save size={14} aria-hidden="true" /> {t("pos.cart.hold", { defaultValue: "Hold" })}
              </button>
              <button
                type="button"
                onClick={handleResume}
                disabled={!cart.held}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-line bg-card px-2 py-2 text-xs font-semibold text-foreground transition hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-50"
              >
                <RotateCcw size={14} aria-hidden="true" /> {t("pos.cart.resume", { defaultValue: "Resume" })}
              </button>
              <button
                type="button"
                onClick={() => cart.clear()}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-line bg-card px-2 py-2 text-xs font-semibold text-foreground transition hover:border-danger hover:text-danger"
              >
                <X size={14} aria-hidden="true" /> {t("common.actions.clear", { defaultValue: "Clear" })}
              </button>
            </div>

            <button
              type="button"
              onClick={submitOrder}
              disabled={cart.lines.length === 0 || placeOrder.isPending}
              className="btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ReceiptText size={16} aria-hidden="true" />
              {placeOrder.isPending
                ? t("common.states.loading", { defaultValue: "Placing order…" })
                : t("common.actions.placeOrder", { defaultValue: "Place order" })}
            </button>
          </div>
        </aside>
      </div>

      {modalItem && (
        <CustomizeModal
          key={modalItem.id}
          item={modalItem}
          onCancel={() => setModalItem(null)}
          onConfirm={(selection) => {
            cart.addLine(buildCartLine(modalItem, selection));
            setModalItem(null);
          }}
        />
      )}
    </div>
  );
}
