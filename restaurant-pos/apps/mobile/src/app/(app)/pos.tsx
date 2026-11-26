import { MaterialCommunityIcons } from "@expo/vector-icons";
import { API_ROUTES, type Locale } from "@restaurant-pos/configuration";
import {
  buildCartLine,
  buildOrderDraft,
  createOrderOfflineOperation,
  localizedItemName,
  minorToRupeeInput,
  normalizeMenuItem,
  parseRupeesToMinor,
  tryCartTotals,
  type PosAddonView,
  type PosCartLine,
  type PosCharges,
  type PosMenuItemView,
} from "@restaurant-pos/pos-core";
import { ORDER_TYPE_LABEL_KEYS } from "@restaurant-pos/shared";
import {
  ORDER_TYPES,
  type DiningTable,
  type OrderType,
} from "@restaurant-pos/types";
import { useQueryClient } from "@tanstack/react-query";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type ListRenderItem,
} from "react-native";
import {
  Alert,
  Badge,
  BottomSheet,
  Button,
  Card,
  Checkbox,
  CloseButton,
  EmptyState,
  Input,
  KeyValue,
  LinkButton,
  LoadingState,
  NumberValue,
  Screen,
  ScreenTitle,
  SearchField,
  Segmented,
  SectionTitle,
  Select,
  Separator,
  Stepper,
  TagGroup,
  TextArea,
} from "@/components/ui";
import { menuThumbnailUri, prefetchThumbnails, ThumbnailImage } from "@/components/kit";
import { NumericKeypad } from "@/components/NumericKeypad";
import { SyncBanner } from "@/components/SyncBanner";
import { Can } from "@/components/designSystem";
import {
  useBranches,
  useCategories,
  useCustomers,
  useDefaultTaxRule,
  useFloors,
  useMenuItems,
  type OrderRecord,
} from "@/hooks/useApiQueries";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { ACTION_PERMISSIONS } from "@/lib/access";
import { api } from "@/lib/api";
import { resolveRequestBranchId } from "@/lib/branchScope";
import { translateKnownMessage } from "@/lib/messages";
import { formatMoney } from "@/lib/money";
import { classifySyncFailure } from "@/lib/syncErrors";
import { useAccess } from "@/providers/AccessProvider";
import { useAuth } from "@/providers/AuthProvider";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { useCartStore } from "@/stores/cart";
import { useLocalOrdersStore } from "@/stores/localOrders";
import { useNotificationStore } from "@/stores/notifications";
import { useOfflineStore } from "@/stores/offline";
import { usePreferencesStore } from "@/stores/preferences";

/** Stable keys keep FlatList identity across store updates. */
const menuKeyExtractor = (item: PosMenuItemView) => item.id;
const lineKeyExtractor = (line: PosCartLine) => line.key;
const tableKeyExtractor = (table: DiningTable) => table.id;

function needsCustomization(item: PosMenuItemView): boolean {
  return (
    item.variants.some((variant) => variant.available) ||
    item.addonGroups.some((group) => group.required || group.minSelect > 0)
  );
}

/** Memoized menu tile: the grid re-renders only when its item or handler changes. */
const MenuItemCard = memo(function MenuItemCard({
  item,
  locale,
  onPress,
}: {
  item: PosMenuItemView;
  locale: Locale;
  onPress: (item: PosMenuItemView) => void;
}) {
  const t = useT();
  const { colors, radii } = useAppTheme();
  const handlePress = useCallback(() => onPress(item), [item, onPress]);
  const uri = menuThumbnailUri(item);

  return (
    <Pressable
      onPress={handlePress}
      disabled={!item.available}
      accessibilityRole="button"
      accessibilityLabel={localizedItemName(item, locale)}
      accessibilityState={{ disabled: !item.available }}
      style={({ pressed }) => ({
        flexBasis: "46%",
        flexGrow: 1,
        minWidth: 0,
        padding: 10,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radii.lg,
        opacity: !item.available ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      {uri ? (
        <ThumbnailImage
          uri={uri}
          accessibilityLabel={localizedItemName(item, locale)}
          style={{ width: "100%", height: 92, borderRadius: radii.md, marginBottom: 8, backgroundColor: colors.muted }}
        />
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 6 }}>
        <Text style={{ color: colors.foreground, fontWeight: "600", fontSize: 14, flexShrink: 1 }} numberOfLines={2}>
          {localizedItemName(item, locale)}
        </Text>
        {item.isBestseller ? <Badge label={t("pos.item.bestseller")} tone="warning" /> : null}
      </View>
      {item.description ? (
        <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 4 }} numberOfLines={2}>
          {item.description}
        </Text>
      ) : null}
      <NumberValue minor={item.priceMinor} locale={locale} tone="primary" style={{ marginTop: 8 }} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 6 }}>
        <View
          style={{
            width: 9,
            height: 9,
            borderRadius: 5,
            borderWidth: 1,
            borderColor: item.isVeg ? colors.success : colors.destructive,
            backgroundColor: item.isVeg ? colors.success : colors.destructive,
          }}
        />
        <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>
          {item.isVeg ? t("pos.item.veg") : t("pos.item.nonVeg")}
        </Text>
      </View>
      {!item.available ? <View style={{ marginTop: 6 }}><Badge label={t("pos.item.unavailable")} tone="danger" /></View> : null}
    </Pressable>
  );
});

/** Memoized search-sheet row. */
const SearchResultRow = memo(function SearchResultRow({
  item,
  locale,
  categoryName,
  onPress,
}: {
  item: PosMenuItemView;
  locale: Locale;
  categoryName: string;
  onPress: (item: PosMenuItemView) => void;
}) {
  const t = useT();
  const { colors, radii } = useAppTheme();
  const handlePress = useCallback(() => onPress(item), [item, onPress]);
  const uri = menuThumbnailUri(item);

  return (
    <Pressable
      onPress={handlePress}
      disabled={!item.available}
      accessibilityRole="button"
      accessibilityLabel={localizedItemName(item, locale)}
      accessibilityState={{ disabled: !item.available }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        padding: 10,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radii.md,
        opacity: !item.available ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      {uri ? (
        <ThumbnailImage
          uri={uri}
          accessibilityLabel={localizedItemName(item, locale)}
          style={{ width: 56, height: 56, borderRadius: radii.sm, backgroundColor: colors.muted }}
        />
      ) : (
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: radii.sm,
            backgroundColor: colors.muted,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialCommunityIcons name="silverware-fork-knife" size={20} color={colors.mutedForeground} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Text style={{ color: colors.foreground, fontWeight: "600", fontSize: 14, flex: 1 }} numberOfLines={1}>
            {localizedItemName(item, locale)}
          </Text>
          {item.isBestseller ? <Badge label={t("pos.best")} tone="warning" /> : null}
        </View>
        <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 2 }} numberOfLines={1}>
          {categoryName}
        </Text>
        <NumberValue minor={item.priceMinor} locale={locale} tone="primary" size="sm" style={{ marginTop: 4 }} />
      </View>
      <View
        style={{
          minWidth: 44,
          minHeight: 44,
          borderRadius: radii.sm,
          backgroundColor: colors.primary,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <MaterialCommunityIcons name="plus" size={20} color={colors.primaryForeground} />
      </View>
    </Pressable>
  );
});

/** Memoized cart line with stable stepper/remove callbacks. */
const CartLineRow = memo(function CartLineRow({
  line,
  locale,
  onQuantityDelta,
  onRemove,
}: {
  line: PosCartLine;
  locale: Locale;
  onQuantityDelta: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
}) {
  const t = useT();
  const { colors } = useAppTheme();
  const handleQuantity = useCallback(
    (value: number) => onQuantityDelta(line.key, value - line.quantity),
    [line.key, line.quantity, onQuantityDelta],
  );
  const handleRemove = useCallback(() => onRemove(line.key), [line.key, onRemove]);

  return (
    <View style={{ marginBottom: 10, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
        <Text style={{ color: colors.foreground, fontWeight: "600", flexShrink: 1, minWidth: 0 }} numberOfLines={1}>
          {localizedItemName(line, locale)}
        </Text>
        <NumberValue minor={(line.unitPriceMinor + line.addonTotalMinor) * line.quantity} locale={locale} size="sm" />
      </View>
      {line.variantName || line.addonNames.length > 0 ? (
        <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 2 }} numberOfLines={2}>
          {[line.variantName, ...line.addonNames].filter(Boolean).join(", ")}
        </Text>
      ) : null}
      {line.notes ? (
        <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 3 }} numberOfLines={2}>
          {t("pos.cart.itemNotes")}: {line.notes}
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 }}>
        <Stepper
          value={line.quantity}
          onValueChange={handleQuantity}
          min={0}
          size="sm"
          label={t("common.labels.quantity")}
          decreaseLabel={t("pos.stepper.decrease")}
          increaseLabel={t("pos.stepper.increase")}
        />
        <Pressable
          onPress={handleRemove}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t("pos.cart.removeLine", { name: localizedItemName(line, locale) })}
          style={{ minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" }}
        >
          <Text style={{ color: colors.destructive, fontSize: 12 }}>{t("common.actions.delete")}</Text>
        </Pressable>
      </View>
    </View>
  );
});

/** Memoized horizontal table chip. */
const TableChip = memo(function TableChip({
  table,
  selected,
  onSelect,
}: {
  table: DiningTable;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const t = useT();
  const { colors, radii } = useAppTheme();
  const handlePress = useCallback(() => onSelect(table.id), [onSelect, table.id]);
  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${t("pos.cart.selectTable")}: ${table.number}`}
      accessibilityState={{ selected }}
      hitSlop={4}
      style={{
        minHeight: 44,
        minWidth: 44,
        paddingHorizontal: 12,
        paddingVertical: 8,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: radii.sm,
        backgroundColor: selected ? colors.primary : colors.card,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.border,
      }}
    >
      <Text style={{ color: selected ? colors.primaryForeground : colors.foreground, fontSize: 12, fontWeight: "600" }}>
        {table.number}
      </Text>
    </Pressable>
  );
});

/** A rupee input that stays editable while a decimal point is being typed. */
function ChargeInput({
  label,
  minor,
  onChange,
}: {
  label: string;
  minor: number;
  onChange: (minor: number) => void;
}) {
  const { colors, radii } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => minorToRupeeInput(minor));
  const lastMinorRef = useRef(minor);
  const value = focused ? draft : minorToRupeeInput(minor);

  // Resync on external changes (e.g. cart reset), but let the user's in-progress
  // text such as "12." survive the echo of their own onChange back through props.
  useEffect(() => {
    if (minor === lastMinorRef.current) return;
    lastMinorRef.current = minor;
    setDraft(minorToRupeeInput(minor));
  }, [minor]);

  const handleTextChange = useCallback(
    (text: string) => {
      setDraft(text);
      const nextMinor = parseRupeesToMinor(text);
      lastMinorRef.current = nextMinor;
      onChange(nextMinor);
    },
    [onChange],
  );
  const handleBlur = useCallback(() => {
    const normalized = parseRupeesToMinor(draft);
    setDraft(minorToRupeeInput(normalized));
    lastMinorRef.current = normalized;
    setFocused(false);
    onChange(normalized);
  }, [draft, onChange]);

  return (
    <View style={{ marginBottom: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <Text style={{ color: colors.mutedForeground, fontSize: 13, flex: 1, minWidth: 0 }} numberOfLines={2}>
          {label}
        </Text>
        <TextInput
          value={value}
          onFocus={() => {
            setDraft(minorToRupeeInput(minor));
            lastMinorRef.current = minor;
            setFocused(true);
          }}
          onChangeText={handleTextChange}
          onBlur={handleBlur}
          keyboardType="decimal-pad"
          placeholder="0.00"
          placeholderTextColor={colors.mutedForeground}
          style={{
            width: 88,
            minWidth: 88,
            minHeight: 44,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radii.sm,
            backgroundColor: colors.card,
            color: colors.foreground,
            paddingHorizontal: 8,
            paddingVertical: 6,
            textAlign: "right",
            textAlignVertical: "center",
          }}
        />
      </View>
      {focused ? (
        <NumericKeypad value={draft} onChange={handleTextChange} label={label} style={{ marginTop: 8 }} />
      ) : null}
    </View>
  );
}

/** Total bar stays pinned directly above the cart action buttons. */
const CartActions = memo(function CartActions({
  showTotal,
  totalMinor,
  itemCount,
  canCreateOrder,
  placing,
  held,
  locale,
  onPlace,
  onHold,
  onResume,
  onClear,
}: {
  showTotal: boolean;
  totalMinor: number | null;
  itemCount: number;
  canCreateOrder: boolean;
  placing: boolean;
  held: boolean;
  locale: Locale;
  onPlace: () => void;
  onHold: () => void;
  onResume: () => void;
  onClear: () => void;
}) {
  const t = useT();
  const { colors } = useAppTheme();
  return (
    <View style={{ marginTop: 8, gap: 8 }}>
      {showTotal ? (
        <View
          accessible
          accessibilityRole="text"
          accessibilityLabel={`${t("pos.cart.grandTotal")}: ${formatMoney(totalMinor ?? 0, locale)}`}
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingVertical: 10,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>
            {t("pos.cart.grandTotal")} · {itemCount}
          </Text>
          <NumberValue minor={totalMinor ?? 0} locale={locale} tone="primary" size="lg" />
        </View>
      ) : null}
      <Can allowed={canCreateOrder}>
        <Button label={t("pos.cart.placeOrder")} onPress={onPlace} disabled={!totalMinor || placing} loading={placing} />
      </Can>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Button label={t("pos.cart.hold")} variant="secondary" onPress={onHold} disabled={itemCount === 0} style={{ flex: 1 }} />
        <Button label={t("pos.cart.resume")} variant="secondary" onPress={onResume} disabled={!held} style={{ flex: 1 }} />
        <Button label={t("pos.cart.clear")} variant="ghost" onPress={onClear} style={{ flex: 1 }} />
      </View>
    </View>
  );
});

export default function PosScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors, radii, spacing } = useAppTheme();
  const { can } = useAccess();
  const { user } = useAuth();
  const canCreateOrder = can(ACTION_PERMISSIONS.createOrder);
  const { width } = useWindowDimensions();
  const stacked = width < 720;
  const online = useOnlineStatus();
  const queryClient = useQueryClient();

  const menu = useMenuItems();
  const categories = useCategories();
  const floors = useFloors();
  const branches = useBranches();
  const taxRule = useDefaultTaxRule();
  const cart = useCartStore();
  const branchId = usePreferencesStore((state) => state.branchId);
  const changeQuantity = useCartStore((state) => state.changeQuantity);
  const removeLine = useCartStore((state) => state.removeLine);
  const setTableId = useCartStore((state) => state.setTableId);
  const setOrderType = useCartStore((state) => state.setOrderType);
  const setCustomer = useCartStore((state) => state.setCustomer);
  const setNotes = useCartStore((state) => state.setNotes);
  const setCharge = useCartStore((state) => state.setCharge);

  const [categoryId, setCategoryId] = useState("all");
  const [search, setSearch] = useState("");
  const [searchSheetOpen, setSearchSheetOpen] = useState(false);
  const [cartSheetOpen, setCartSheetOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customizing, setCustomizing] = useState<PosMenuItemView | null>(null);
  const [variantId, setVariantId] = useState<string | undefined>();
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [lineNotes, setLineNotes] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeError, setNoticeError] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [adding, setAdding] = useState(false);
  const placingRef = useRef(false);
  const addingRef = useRef(false);

  const customers = useCustomers(customerSearch);

  const items = useMemo(
    () => (menu.data ?? []).map((item) => normalizeMenuItem(item, taxRule)),
    [menu.data, taxRule],
  );
  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryId !== "all" && item.categoryId !== categoryId) return false;
      if (!query) return true;
      return `${item.name} ${item.nameTa ?? ""}`.toLowerCase().includes(query);
    });
  }, [items, categoryId, search]);
  const categoryOptions = useMemo(
    () => [
      { label: t("pos.all"), value: "all" },
      ...(categories.data ?? []).map((category) => ({
        label: locale.startsWith("ta") && category.nameTa ? category.nameTa : category.name,
        value: category.id,
      })),
    ],
    [categories.data, locale, t],
  );
  const categoryLabels = useMemo(() => {
    const labels = new Map<string, string>();
    for (const category of categories.data ?? []) {
      labels.set(
        category.id,
        locale.startsWith("ta") && category.nameTa ? category.nameTa : category.name,
      );
    }
    return labels;
  }, [categories.data, locale]);
  const orderTypeOptions = useMemo(
    () => ORDER_TYPES.map((type) => ({ label: t(ORDER_TYPE_LABEL_KEYS[type]), value: type })),
    [t],
  );
  const customerOptions = useMemo(
    () => [
      { label: t("pos.cart.noCustomer"), value: "" },
      ...(customers.data ?? []).map((customer) => ({ label: customer.name, value: customer.id })),
    ],
    [customers.data, t],
  );
  const selectedCategoryLabel =
    categoryId === "all" ? t("pos.all") : categoryLabels.get(categoryId) ?? t("pos.all");
  const totals = useMemo(
    () => tryCartTotals(cart.lines, cart.charges, taxRule),
    [cart.lines, cart.charges, taxRule],
  );
  const tables = useMemo(() => (floors.data ?? []).flatMap((floor) => floor.tables ?? []), [floors.data]);
  const availableVariants = useMemo(
    () => customizing?.variants.filter((variant) => variant.available) ?? [],
    [customizing],
  );
  const preview = customizing
    ? buildCartLine(customizing, { variantId, addonIds, quantity, notes: lineNotes })
    : null;

  // Warm only the first thumbnails that will actually be visible.
  useEffect(() => {
    prefetchThumbnails(visibleItems.map((item) => menuThumbnailUri(item)));
  }, [visibleItems]);

  const showNotice = useCallback((message: string, error = false) => {
    setNotice(message);
    setNoticeError(error);
  }, []);
  const openCustomize = useCallback((item: PosMenuItemView) => {
    setCustomizing(item);
    setVariantId(item.variants.find((variant) => variant.available)?.id);
    setAddonIds([]);
    setQuantity(1);
    setLineNotes("");
  }, []);
  const addFromSheet = useCallback(
    (item: PosMenuItemView) => {
      setSearchSheetOpen(false);
      if (needsCustomization(item)) {
        openCustomize(item);
        return;
      }
      void cart.addLine(buildCartLine(item, { quantity: 1, addonIds: [] }));
      showNotice(t("pos.messages.added", { name: localizedItemName(item, locale) }));
    },
    [cart, locale, openCustomize, showNotice, t],
  );
  const categoryLabel = useCallback(
    (item: PosMenuItemView) => categoryLabels.get(item.categoryId) ?? t("pos.all"),
    [categoryLabels, t],
  );
  const handleCategoryChange = useCallback((values: string[]) => setCategoryId(values[0] ?? "all"), []);
  const handleQuantityDelta = useCallback(
    (key: string, delta: number) => void changeQuantity(key, delta),
    [changeQuantity],
  );
  const handleRemoveLine = useCallback((key: string) => void removeLine(key), [removeLine]);
  const handleSelectTable = useCallback(
    (id: string) => void setTableId(cart.tableId === id ? undefined : id),
    [cart.tableId, setTableId],
  );
  const handleCustomerSelect = useCallback(
    (value: string) => {
      void setCustomer(
        value ? { id: value, name: customers.data?.find((item) => item.id === value)?.name ?? value } : undefined,
      );
    },
    [customers.data, setCustomer],
  );
  const handleOrderTypeChange = useCallback((value: OrderType) => void setOrderType(value), [setOrderType]);
  const handleNotesChange = useCallback((value: string) => void setNotes(value), [setNotes]);
  const handleChargeChange = useCallback(
    (key: keyof PosCharges, minor: number) => void setCharge(key, minor),
    [setCharge],
  );
  const handleQuantityKeypad = useCallback((text: string) => {
    setQuantity(Math.max(1, Math.floor(Number(text) || 1)));
  }, []);
  const handleCloseSearchSheet = useCallback(() => setSearchSheetOpen(false), []);
  const handleCloseCartSheet = useCallback(() => setCartSheetOpen(false), []);
  const handleHold = useCallback(() => {
    if (cart.hold()) showNotice(t("pos.messages.orderHeld"));
  }, [cart, showNotice, t]);
  const handleResume = useCallback(() => {
    if (cart.resume()) showNotice(t("pos.messages.orderResumed"));
  }, [cart, showNotice, t]);
  const handleClear = useCallback(() => void cart.clear(), [cart]);
  const toggleAddon = useCallback(
    (addon: PosAddonView) => {
      setAddonIds((current) => {
        if (current.includes(addon.id)) return current.filter((id) => id !== addon.id);
        if (addon.maxSelect > 0 && customizing) {
          const group = customizing.addonGroups.find((entry) => entry.id === addon.groupId);
          const inGroup = current.filter((id) => group?.addons.some((entry) => entry.id === id));
          if (inGroup.length >= addon.maxSelect) return current;
        }
        return [...current, addon.id];
      });
    },
    [customizing],
  );
  const confirmAdd = useCallback(async () => {
    if (addingRef.current || !customizing) return;
    addingRef.current = true;
    setAdding(true);
    try {
      await cart.addLine(
        buildCartLine(customizing, { variantId, addonIds, quantity, notes: lineNotes }),
      );
      setCustomizing(null);
    } finally {
      addingRef.current = false;
      setAdding(false);
    }
  }, [addonIds, cart, customizing, lineNotes, quantity, variantId]);

  const renderMenuItem = useCallback<ListRenderItem<PosMenuItemView>>(
    ({ item }) => <MenuItemCard item={item} locale={locale} onPress={openCustomize} />,
    [locale, openCustomize],
  );
  const renderSearchItem = useCallback<ListRenderItem<PosMenuItemView>>(
    ({ item }) => (
      <SearchResultRow
        item={item}
        locale={locale}
        categoryName={categoryLabel(item)}
        onPress={addFromSheet}
      />
    ),
    [addFromSheet, categoryLabel, locale],
  );
  const renderCartLine = useCallback<ListRenderItem<PosCartLine>>(
    ({ item }) => (
      <CartLineRow line={item} locale={locale} onQuantityDelta={handleQuantityDelta} onRemove={handleRemoveLine} />
    ),
    [handleQuantityDelta, handleRemoveLine, locale],
  );
  const renderTableChip = useCallback<ListRenderItem<DiningTable>>(
    ({ item }) => (
      <TableChip table={item} selected={cart.tableId === item.id} onSelect={handleSelectTable} />
    ),
    [cart.tableId, handleSelectTable],
  );

  const menuEmpty = useMemo(() => <EmptyState message={t("common.states.noResults")} />, [t]);
  const cartEmpty = useMemo(() => <EmptyState message={t("pos.cart.empty")} />, [t]);
  const searchHeader = useMemo(
    () => (
      <>
        <SearchField value={search} onChangeText={setSearch} placeholder={t("pos.searchPlaceholder")} />
        <TagGroup
          label={t("pos.categories")}
          options={categoryOptions}
          selectedValues={[categoryId]}
          onSelectionChange={handleCategoryChange}
          selectionMode="single"
          style={{ marginBottom: 12 }}
        />
        {menu.isError ? <Alert tone="danger" title={t("common.states.error")} /> : null}
        {menu.isLoading ? <LoadingState /> : null}
      </>
    ),
    [categoryId, categoryOptions, handleCategoryChange, menu.isError, menu.isLoading, search, t],
  );
  const cartFooter = useMemo(
    () => (
      <>
        <TextArea
          value={cart.notes}
          onChangeText={handleNotesChange}
          placeholder={t("pos.cart.notes")}
          accessibilityLabel={t("pos.cart.notes")}
          minHeight={50}
          variant="secondary"
          style={{ marginBottom: 12 }}
        />
        <SectionTitle title={t("pos.cart.charges")} />
        <ChargeInput
          label={t("pos.cart.discount")}
          minor={cart.charges.orderDiscountMinor}
          onChange={(minor) => handleChargeChange("orderDiscountMinor", minor)}
        />
        <ChargeInput
          label={t("pos.cart.serviceCharge")}
          minor={cart.charges.serviceChargeMinor}
          onChange={(minor) => handleChargeChange("serviceChargeMinor", minor)}
        />
        <ChargeInput
          label={t("pos.cart.deliveryCharge")}
          minor={cart.charges.deliveryChargeMinor}
          onChange={(minor) => handleChargeChange("deliveryChargeMinor", minor)}
        />
        {totals ? (
          <Card style={{ marginTop: 6 }}>
            <KeyValue label={t("pos.cart.subtotal")} value={formatMoney(totals.subtotalMinor, locale)} />
            {totals.discountMinor > 0 ? (
              <KeyValue label={t("pos.cart.discount")} value={`- ${formatMoney(totals.discountMinor, locale)}`} />
            ) : null}
            {totals.igstMinor > 0 ? (
              <KeyValue label={`${t("pos.cart.tax")} (${t("receipt.labels.igst")})`} value={formatMoney(totals.igstMinor, locale)} />
            ) : (
              <>
                <KeyValue label={`${t("pos.cart.tax")} (${t("receipt.labels.cgst")})`} value={formatMoney(totals.cgstMinor, locale)} />
                <KeyValue label={`${t("pos.cart.tax")} (${t("receipt.labels.sgst")})`} value={formatMoney(totals.sgstMinor, locale)} />
              </>
            )}
            {totals.serviceChargeMinor > 0 ? (
              <KeyValue label={t("pos.cart.serviceCharge")} value={formatMoney(totals.serviceChargeMinor, locale)} />
            ) : null}
            {totals.deliveryChargeMinor > 0 ? (
              <KeyValue label={t("pos.cart.deliveryCharge")} value={formatMoney(totals.deliveryChargeMinor, locale)} />
            ) : null}
            <Separator style={{ marginVertical: 6 }} />
            <KeyValue label={t("pos.cart.grandTotal")} value={formatMoney(totals.totalMinor, locale)} />
          </Card>
        ) : null}
      </>
    ),
    [cart.charges, cart.notes, handleChargeChange, handleNotesChange, locale, t, totals],
  );

  const placeOrder = useCallback(async () => {
    if (!canCreateOrder || placingRef.current || !totals) return;
    placingRef.current = true;
    setPlacing(true);
    try {
      const idempotencyKey = cart.ensureIdempotencyKey();
      const result = buildOrderDraft({
        branchId:
          resolveRequestBranchId(user?.branchId, branchId, branches.data?.[0]?.id) ?? "default",
        idempotencyKey,
        orderType: cart.orderType,
        lines: cart.lines,
        tableId: cart.tableId,
        customerId: cart.customerId,
        notes: cart.notes,
        charges: cart.charges,
        serviceTaxRule: taxRule,
      });
      if (!result.ok) {
        showNotice(
          `${t("pos.messages.validationFailed")}: ${translateKnownMessage(locale, result.message, "api.errors.validationFailed")}`,
          true,
        );
        return;
      }

      const operation = createOrderOfflineOperation(result.payload, result.idempotencyKey);
      const cached = {
        id: result.idempotencyKey,
        orderNumber: `TEMP-${result.idempotencyKey.slice(0, 8).toUpperCase()}`,
        totalMinor: result.totalMinor,
        status: "PENDING" as const,
        createdAt: operation.createdAt,
        itemCount: cart.lines.length,
        synced: false,
      };

      async function finishOffline() {
        try {
          await useOfflineStore.getState().enqueue(operation);
          await useLocalOrdersStore.getState().upsert(cached);
          await useNotificationStore.getState().add({
            titleKey: "notifications.orderCreated",
            titleParams: { number: cached.orderNumber },
            bodySegments: [{ text: cached.orderNumber }],
            kind: "order",
          });
          await cart.clear();
          setCartSheetOpen(false);
          showNotice(t("pos.messages.offlineQueued"));
        } catch {
          // Queue/storage failures must be visible; keep the cart for a retry.
          showNotice(t("pos.messages.orderFailed"), true);
        }
      }

      if (!online) {
        await finishOffline();
        return;
      }

      try {
        const created = await api.post<OrderRecord>(API_ROUTES.orders, result.body, {
          headers: { "Idempotency-Key": result.idempotencyKey },
        });
        await useLocalOrdersStore.getState().upsert({
          id: created.id,
          orderNumber: created.orderNumber,
          totalMinor: Math.round(Number(created.total) * 100),
          status: created.status,
          createdAt: created.createdAt,
          itemCount: cached.itemCount,
          synced: true,
        });
        await useNotificationStore.getState().add({
          titleKey: "notifications.orderCreated",
          titleParams: { number: created.orderNumber },
          bodySegments: [{ text: created.orderNumber }],
          kind: "order",
        });
        await queryClient.invalidateQueries({ queryKey: ["orders"] });
        await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
        await cart.clear();
        setCartSheetOpen(false);
        showNotice(t("pos.messages.orderPlaced"));
      } catch (error) {
        // 4xx means the request was rejected (bad item, validation, conflict).
        // Queueing it would replay the same terminal error forever and lose the
        // cart; only transport/server failures are safe to replay.
        if (classifySyncFailure(error) === "retryable") {
          await finishOffline();
        } else {
          showNotice(t("pos.messages.orderFailed"), true);
        }
      }
    } catch {
      showNotice(t("pos.messages.orderFailed"), true);
    } finally {
      placingRef.current = false;
      setPlacing(false);
    }
  }, [
    branchId,
    branches.data,
    canCreateOrder,
    cart,
    locale,
    online,
    queryClient,
    showNotice,
    t,
    taxRule,
    totals,
    user,
  ]);

  // Keep the button callback stable while always invoking the latest closure.
  const placeOrderRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    placeOrderRef.current = placeOrder;
  }, [placeOrder]);
  const handlePlace = useCallback(() => void placeOrderRef.current(), []);

  const cartBody = (
    <>
      <Segmented
        options={orderTypeOptions}
        value={cart.orderType}
        onChange={handleOrderTypeChange}
        variant="secondary"
      />
      {cart.orderType === "DINE_IN" ? (
        <FlatList
          horizontal
          data={tables}
          keyExtractor={tableKeyExtractor}
          renderItem={renderTableChip}
          initialNumToRender={8}
          windowSize={5}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ marginBottom: 8, flexShrink: 1, minHeight: 0 }}
        />
      ) : null}

      <View style={{ marginBottom: 10, flexShrink: 1, minHeight: 0 }}>
        <Input
          value={customerSearch}
          onChangeText={setCustomerSearch}
          placeholder={t("pos.cart.searchCustomer")}
          accessibilityLabel={t("pos.cart.searchCustomer")}
          variant="secondary"
          size="sm"
          style={{ marginBottom: 6 }}
        />
        <Select
          label={t("pos.cart.customer")}
          placeholder={t("pos.cart.selectCustomer")}
          options={customerOptions}
          value={cart.customerId ?? ""}
          onValueChange={handleCustomerSelect}
          disabled={customers.isLoading}
        />
        {cart.customerName ? (
          <Text style={{ color: colors.primary, fontSize: 11, marginTop: 4 }}>{cart.customerName}</Text>
        ) : null}
      </View>

      <FlatList
        data={cart.lines}
        keyExtractor={lineKeyExtractor}
        renderItem={renderCartLine}
        initialNumToRender={8}
        windowSize={5}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={cartEmpty}
        ListFooterComponent={cartFooter}
      />
    </>
  );

  return (
    <Screen
      scroll={false}
      keyboardAvoiding
      safeAreaEdges={["top", "bottom"]}
      style={{ paddingHorizontal: spacing.panel, paddingTop: spacing.panel }}
    >
      <ScreenTitle
        title={t("pos.title")}
        subtitle={t("app.tagline")}
        eyebrow={t("app.name")}
        icon={<MaterialCommunityIcons name="cash-register" size={22} color={colors.primary} />}
      />
      <SyncBanner />
      {notice ? <Alert tone={noticeError ? "danger" : "success"} title={notice} /> : null}
      {cart.held ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: colors.secondary,
            borderRadius: radii.md,
            paddingHorizontal: 10,
            paddingVertical: 8,
            marginBottom: 10,
          }}
        >
          <Text style={{ color: colors.foreground, fontSize: 12 }}>{t("pos.messages.orderHeld")}</Text>
          <Button label={t("pos.cart.resume")} variant="tertiary" size="sm" onPress={handleResume} />
        </View>
      ) : null}

      <View
        style={{
          flexDirection: stacked ? "column" : "row",
          gap: 10,
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Menu pane */}
        <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
          {stacked ? (
            <Card style={{ marginBottom: 10, padding: 12, gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ color: colors.foreground, fontWeight: "700", fontSize: 15 }}>
                    {t("pos.title")}
                  </Text>
                  <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }} numberOfLines={1}>
                    {selectedCategoryLabel}{search.trim() ? ` · ${search.trim()}` : ""}
                  </Text>
                </View>
                <Badge label={`${visibleItems.length}`} tone="info" />
              </View>
              <Button
                label={t("pos.searchPlaceholder")}
                variant="secondary"
                onPress={() => setSearchSheetOpen(true)}
                icon={<MaterialCommunityIcons name="magnify" size={18} color={colors.foreground} />}
              />
            </Card>
          ) : (
            <>
              <SearchField value={search} onChangeText={setSearch} placeholder={t("pos.searchPlaceholder")} />
              <TagGroup
                label={t("pos.categories")}
                options={categoryOptions}
                selectedValues={[categoryId]}
                onSelectionChange={handleCategoryChange}
                selectionMode="single"
                style={{ marginBottom: 12 }}
              />
              {menu.isError ? <Alert tone="danger" title={t("common.states.error")} /> : null}
              {menu.isLoading ? <LoadingState /> : null}
              <FlatList
                data={visibleItems}
                keyExtractor={menuKeyExtractor}
                renderItem={renderMenuItem}
                numColumns={2}
                initialNumToRender={8}
                windowSize={5}
                columnWrapperStyle={{ gap: 10 }}
                contentContainerStyle={{ gap: 10, paddingBottom: 12 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                ListEmptyComponent={menuEmpty}
              />
            </>
          )}
          {stacked ? (
            <Pressable
              onPress={() => setCartSheetOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`${t("pos.cart.title")}: ${cart.lines.length}`}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                minHeight: 56,
                paddingHorizontal: 12,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radii.md,
                backgroundColor: colors.card,
              }}
            >
              <Text style={{ color: colors.foreground, fontWeight: "600", fontSize: 14 }}>
                {t("pos.cart.title")} · {cart.lines.length}
              </Text>
              <NumberValue minor={totals?.totalMinor ?? 0} locale={locale} size="sm" tone="primary" />
            </Pressable>
          ) : null}
        </View>

        {/* Cart pane: split on tablets, bottom sheet on narrow phones. */}
        {!stacked ? (
          <View
            style={{
              flex: 2,
              minWidth: 0,
              minHeight: 0,
              flexShrink: 1,
              borderLeftWidth: 1,
              borderLeftColor: colors.border,
              paddingLeft: 10,
            }}
          >
            <Text style={{ color: colors.foreground, fontWeight: "700", fontSize: 15, marginBottom: 8 }}>
              {t("pos.cart.title")}
            </Text>
            {cartBody}
            <CartActions
              showTotal={false}
              totalMinor={totals?.totalMinor ?? null}
              itemCount={cart.lines.length}
              canCreateOrder={canCreateOrder}
              placing={placing}
              held={cart.held !== null}
              locale={locale}
              onPlace={handlePlace}
              onHold={handleHold}
              onResume={handleResume}
              onClear={handleClear}
            />
          </View>
        ) : null}
      </View>

      {/* Item search sheet */}
      <BottomSheet
        visible={searchSheetOpen}
        onClose={handleCloseSearchSheet}
        title={t("pos.allItems")}
        accessibilityLabel={t("pos.allItems")}
        scroll={false}
        style={{ height: "85%" }}
        contentStyle={{ paddingBottom: 24 }}
      >
        <FlatList
          data={visibleItems}
          keyExtractor={menuKeyExtractor}
          renderItem={renderSearchItem}
          initialNumToRender={10}
          windowSize={5}
          contentContainerStyle={{ gap: 8 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={searchHeader}
          ListEmptyComponent={menuEmpty}
        />
      </BottomSheet>

      {/* Cart sheet on narrow phones */}
      <BottomSheet
        visible={stacked && cartSheetOpen}
        onClose={handleCloseCartSheet}
        title={t("pos.cart.title")}
        accessibilityLabel={t("pos.cart.title")}
        scroll={false}
        style={{ height: "92%" }}
      >
        <View style={{ flex: 1, minHeight: 0 }}>
          {cartBody}
          <CartActions
            showTotal
            totalMinor={totals?.totalMinor ?? null}
            itemCount={cart.lines.length}
            canCreateOrder={canCreateOrder}
            placing={placing}
            held={cart.held !== null}
            locale={locale}
            onPlace={handlePlace}
            onHold={handleHold}
            onResume={handleResume}
            onClear={handleClear}
          />
        </View>
      </BottomSheet>

      <Modal
        visible={Boolean(customizing)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setCustomizing(null)}
      >
        <Screen keyboardAvoiding safeAreaEdges={["top", "bottom"]}>
          {customizing ? (
            <>
              <ScreenTitle
                title={localizedItemName(customizing, locale)}
                subtitle={t("pos.item.add")}
                action={
                  <CloseButton
                    onPress={() => setCustomizing(null)}
                    accessibilityLabel={t("common.actions.close")}
                  />
                }
              />
              {preview ? (
                <NumberValue
                  minor={preview.unitPriceMinor + preview.addonTotalMinor}
                  locale={locale}
                  tone="primary"
                  size="lg"
                  style={{ marginBottom: 12 }}
                />
              ) : null}
              {availableVariants.length > 0 ? (
                <>
                  <SectionTitle title={t("pos.variant")} />
                  <Segmented
                    options={availableVariants.map((variant) => ({ label: variant.name, value: variant.id }))}
                    value={variantId ?? availableVariants[0]?.id ?? ""}
                    onChange={setVariantId}
                    variant="primary"
                  />
                </>
              ) : null}
              {customizing.addonGroups.length > 0 ? (
                <>
                  <SectionTitle title={t("pos.item.addons")} />
                  {customizing.addonGroups.map((group) => (
                    <View key={group.id} style={{ marginBottom: 12 }}>
                      <Text style={{ color: colors.foreground, fontWeight: "600", marginBottom: 4 }}>{group.name}</Text>
                      {group.addons.map((addon) => {
                        const checked = addonIds.includes(addon.id);
                        return (
                          <Checkbox
                            key={addon.id}
                            checked={checked}
                            disabled={!addon.available}
                            onPress={() => toggleAddon(addon)}
                            size="sm"
                            accessibilityLabel={addon.name}
                            style={{ paddingVertical: 10 }}
                            label={
                              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, flex: 1 }}>
                                <Text style={{ color: checked ? colors.primary : colors.foreground, flexShrink: 1 }} numberOfLines={2}>
                                  {addon.name}
                                </Text>
                                <Text style={{ color: colors.mutedForeground }}>{formatMoney(addon.priceMinor, locale)}</Text>
                              </View>
                            }
                          />
                        );
                      })}
                    </View>
                  ))}
                </>
              ) : null}
              <SectionTitle title={t("common.labels.quantity")} />
              <Stepper
                value={quantity}
                onValueChange={setQuantity}
                min={1}
                label={t("common.labels.quantity")}
                decreaseLabel={t("pos.stepper.decrease")}
                increaseLabel={t("pos.stepper.increase")}
                style={{ marginBottom: 12 }}
              />
              <NumericKeypad
                value={String(quantity)}
                decimal={false}
                onChange={handleQuantityKeypad}
                label={t("common.labels.quantity")}
                style={{ marginBottom: 16 }}
              />
              <SectionTitle title={t("pos.cart.itemNotes")} />
              <TextArea
                value={lineNotes}
                onChangeText={setLineNotes}
                placeholder={t("pos.cart.itemNotes")}
                accessibilityLabel={t("pos.cart.itemNotes")}
                variant="secondary"
                minHeight={60}
                style={{ marginBottom: 16 }}
              />
              <Button
                label={t("pos.item.add")}
                onPress={() => void confirmAdd()}
                disabled={adding}
                loading={adding}
              />
              <View style={{ marginTop: 10, marginBottom: 24 }}>
                <LinkButton label={t("common.actions.cancel")} onPress={() => setCustomizing(null)} />
              </View>
            </>
          ) : null}
        </Screen>
      </Modal>
    </Screen>
  );
}
