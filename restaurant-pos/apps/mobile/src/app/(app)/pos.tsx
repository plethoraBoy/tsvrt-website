import { MaterialCommunityIcons } from "@expo/vector-icons";
import { API_ROUTES } from "@restaurant-pos/configuration";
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
  type PosMenuItemView,
} from "@restaurant-pos/pos-core";
import { ORDER_TYPE_LABEL_KEYS } from "@restaurant-pos/shared";
import { ORDER_TYPES } from "@restaurant-pos/types";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Modal, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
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

  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 8 }}>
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
        onChangeText={(text) => {
          setDraft(text);
          const nextMinor = parseRupeesToMinor(text);
          lastMinorRef.current = nextMinor;
          onChange(nextMinor);
        }}
        onBlur={() => {
          const normalized = parseRupeesToMinor(draft);
          setDraft(minorToRupeeInput(normalized));
          lastMinorRef.current = normalized;
          setFocused(false);
          onChange(normalized);
        }}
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
  );
}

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

  const [categoryId, setCategoryId] = useState("all");
  const [search, setSearch] = useState("");
  const [searchSheetOpen, setSearchSheetOpen] = useState(false);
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
  const selectedCategory = categories.data?.find((entry) => entry.id === categoryId);
  const selectedCategoryLabel =
    categoryId === "all"
      ? t("pos.all")
      : selectedCategory
        ? locale.startsWith("ta") && selectedCategory.nameTa
          ? selectedCategory.nameTa
          : selectedCategory.name
        : t("pos.all");
  const totals = useMemo(
    () => tryCartTotals(cart.lines, cart.charges, taxRule),
    [cart.lines, cart.charges, taxRule],
  );
  const tables = useMemo(() => (floors.data ?? []).flatMap((floor) => floor.tables ?? []), [floors.data]);
  const availableVariants = customizing?.variants.filter((variant) => variant.available) ?? [];
  const preview = customizing
    ? buildCartLine(customizing, { variantId, addonIds, quantity, notes: lineNotes })
    : null;

  function showNotice(message: string, error = false) {
    setNotice(message);
    setNoticeError(error);
  }

  function openCustomize(item: PosMenuItemView) {
    setCustomizing(item);
    setVariantId(item.variants.find((variant) => variant.available)?.id);
    setAddonIds([]);
    setQuantity(1);
    setLineNotes("");
  }

  function needsCustomization(item: PosMenuItemView) {
    return (
      item.variants.some((variant) => variant.available) ||
      item.addonGroups.some((group) => group.required || group.minSelect > 0)
    );
  }

  function categoryLabel(item: PosMenuItemView) {
    const category = categories.data?.find((entry) => entry.id === item.categoryId);
    if (!category) return t("pos.all");
    return locale.startsWith("ta") && category.nameTa ? category.nameTa : category.name;
  }

  function addFromSheet(item: PosMenuItemView) {
    setSearchSheetOpen(false);
    if (needsCustomization(item)) {
      openCustomize(item);
      return;
    }
    void cart.addLine(buildCartLine(item, { quantity: 1, addonIds: [] }));
    showNotice(t("pos.messages.added", { name: localizedItemName(item, locale) }));
  }

  function toggleAddon(addon: PosAddonView) {
    setAddonIds((current) => {
      if (current.includes(addon.id)) return current.filter((id) => id !== addon.id);
      if (addon.maxSelect > 0 && customizing) {
        const group = customizing.addonGroups.find((entry) => entry.id === addon.groupId);
        const inGroup = current.filter((id) => group?.addons.some((entry) => entry.id === id));
        if (inGroup.length >= addon.maxSelect) return current;
      }
      return [...current, addon.id];
    });
  }

  async function confirmAdd() {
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
  }

  function onHold() {
    if (cart.hold()) showNotice(t("pos.messages.orderHeld"));
  }

  function onResume() {
    if (cart.resume()) showNotice(t("pos.messages.orderResumed"));
  }

  async function placeOrder() {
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
  }

  return (
    <Screen
      scroll={false}
      keyboardAvoiding
      style={{ paddingHorizontal: spacing.panel, paddingTop: spacing.panel }}
    >
      <ScreenTitle
        title={t("pos.title")}
        subtitle={t("app.tagline")}
        eyebrow={t("app.name")}
        icon={<MaterialCommunityIcons name="cash-register" size={22} color={colors.primary} />}
      />
      <SyncBanner />
      {notice ? (
        <Alert tone={noticeError ? "danger" : "success"} title={notice} />
      ) : null}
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
          <Button label={t("pos.cart.resume")} variant="tertiary" size="sm" onPress={onResume} />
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
        <View style={{ flex: stacked ? 0 : 3, minWidth: 0, minHeight: 0, flexShrink: 1 }}>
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
                options={[
                  { label: t("pos.all"), value: "all" },
                  ...(categories.data ?? []).map((category) => ({
                    label: locale.startsWith("ta") && category.nameTa ? category.nameTa : category.name,
                    value: category.id,
                  })),
                ]}
                selectedValues={[categoryId]}
                onSelectionChange={(values) => setCategoryId(values[0] ?? "all")}
                selectionMode="single"
                style={{ marginBottom: 12 }}
              />
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {menu.isError ? <Alert tone="danger" title={t("common.states.error")} /> : null}
                {menu.isLoading ? <LoadingState /> : null}
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, paddingBottom: 12 }}>
                  {visibleItems.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => openCustomize(item)}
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
                      {item.imageUrl ? (
                        <Image
                          source={{ uri: item.imageUrl }}
                          resizeMode="cover"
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
                  ))}
                  {!menu.isError && !menu.isLoading && visibleItems.length === 0 ? (
                    <EmptyState message={t("common.states.noResults")} />
                  ) : null}
                </View>
              </ScrollView>
            </>
          )}
        </View>

        {/* Cart pane */}
        <View
          style={{
            flex: stacked ? 1 : 2,
            minWidth: 0,
            minHeight: 0,
            flexShrink: 1,
            ...(stacked
              ? { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }
              : { borderLeftWidth: 1, borderLeftColor: colors.border, paddingLeft: 10 }),
          }}
        >
          <Text style={{ color: colors.foreground, fontWeight: "700", fontSize: 15, marginBottom: 8 }}>
            {t("pos.cart.title")}
          </Text>
          <Segmented
            options={ORDER_TYPES.map((type) => ({ label: t(ORDER_TYPE_LABEL_KEYS[type]), value: type }))}
            value={cart.orderType}
            onChange={(value) => void cart.setOrderType(value)}
            variant="secondary"
          />
          {cart.orderType === "DINE_IN" ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={{ marginBottom: 8, flexShrink: 1, minHeight: 0 }}
            >
              <View style={{ flexDirection: "row", gap: 6 }}>
                {tables.map((table) => {
                  const selected = cart.tableId === table.id;
                  return (
                    <Pressable
                      key={table.id}
                      onPress={() => void cart.setTableId(selected ? undefined : table.id)}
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
                })}
              </View>
            </ScrollView>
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
              options={[
                { label: t("pos.cart.noCustomer"), value: "" },
                ...(customers.data ?? []).map((customer) => ({
                  label: customer.name,
                  value: customer.id,
                })),
              ]}
              value={cart.customerId ?? ""}
              onValueChange={(value) =>
                void cart.setCustomer(
                  value
                    ? {
                        id: value,
                        name:
                          customers.data?.find((customer) => customer.id === value)?.name ?? value,
                      }
                    : undefined,
                )
              }
              disabled={customers.isLoading}
            />
            {cart.customerName ? (
              <Text style={{ color: colors.primary, fontSize: 11, marginTop: 4 }}>{cart.customerName}</Text>
            ) : null}
          </View>

          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {cart.lines.length === 0 ? <EmptyState message={t("pos.cart.empty")} /> : null}
            {cart.lines.map((line) => (
              <View key={line.key} style={{ marginBottom: 10, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                  <Text
                    style={{ color: colors.foreground, fontWeight: "600", flexShrink: 1, minWidth: 0 }}
                    numberOfLines={1}
                  >
                    {localizedItemName(line, locale)}
                  </Text>
                  <NumberValue
                    minor={(line.unitPriceMinor + line.addonTotalMinor) * line.quantity}
                    locale={locale}
                    size="sm"
                  />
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
                    onValueChange={(value) => void cart.changeQuantity(line.key, value - line.quantity)}
                    min={0}
                    size="sm"
                    label={t("common.labels.quantity")}
                    decreaseLabel={t("pos.stepper.decrease")}
                    increaseLabel={t("pos.stepper.increase")}
                  />
                  <Pressable
                    onPress={() => void cart.removeLine(line.key)}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel={t("pos.cart.removeLine", { name: localizedItemName(line, locale) })}
                    style={{ minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" }}
                  >
                    <Text style={{ color: colors.destructive, fontSize: 12 }}>{t("common.actions.delete")}</Text>
                  </Pressable>
                </View>
              </View>
            ))}

            <TextArea
              value={cart.notes}
              onChangeText={(value) => void cart.setNotes(value)}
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
              onChange={(minor) => void cart.setCharge("orderDiscountMinor", minor)}
            />
            <ChargeInput
              label={t("pos.cart.serviceCharge")}
              minor={cart.charges.serviceChargeMinor}
              onChange={(minor) => void cart.setCharge("serviceChargeMinor", minor)}
            />
            <ChargeInput
              label={t("pos.cart.deliveryCharge")}
              minor={cart.charges.deliveryChargeMinor}
              onChange={(minor) => void cart.setCharge("deliveryChargeMinor", minor)}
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
          </ScrollView>

          <View style={{ marginTop: 8, gap: 8 }}>
            <Can allowed={canCreateOrder}>
              <Button
                label={t("pos.cart.placeOrder")}
                onPress={() => void placeOrder()}
                disabled={!totals || placing}
                loading={placing}
              />
            </Can>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Button
                label={t("pos.cart.hold")}
                variant="secondary"
                onPress={onHold}
                disabled={cart.lines.length === 0}
                style={{ flex: 1 }}
              />
              <Button label={t("pos.cart.resume")} variant="secondary" onPress={onResume} disabled={!cart.held} style={{ flex: 1 }} />
              <Button label={t("pos.cart.clear")} variant="ghost" onPress={() => void cart.clear()} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </View>

      <BottomSheet
        visible={searchSheetOpen}
        onClose={() => setSearchSheetOpen(false)}
        title={t("pos.allItems")}
        accessibilityLabel={t("pos.allItems")}
        contentStyle={{ paddingBottom: 24 }}
      >
        <SearchField
          value={search}
          onChangeText={setSearch}
          placeholder={t("pos.searchPlaceholder")}
        />
        <TagGroup
          label={t("pos.categories")}
          options={[
            { label: t("pos.all"), value: "all" },
            ...(categories.data ?? []).map((category) => ({
              label: locale.startsWith("ta") && category.nameTa ? category.nameTa : category.name,
              value: category.id,
            })),
          ]}
          selectedValues={[categoryId]}
          onSelectionChange={(values) => setCategoryId(values[0] ?? "all")}
          selectionMode="single"
          style={{ marginBottom: 12 }}
        />
        {menu.isError ? <Alert tone="danger" title={t("common.states.error")} /> : null}
        {menu.isLoading ? <LoadingState /> : null}
        <View style={{ gap: 8 }}>
          {visibleItems.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => addFromSheet(item)}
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
              {item.imageUrl ? (
                <Image
                  source={{ uri: item.imageUrl }}
                  resizeMode="cover"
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
                  {categoryLabel(item)}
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
          ))}
          {!menu.isError && !menu.isLoading && visibleItems.length === 0 ? (
            <EmptyState message={t("common.states.noResults")} />
          ) : null}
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
                <LinkButton
                  label={t("common.actions.cancel")}
                  onPress={() => setCustomizing(null)}
                />
              </View>
            </>
          ) : null}
        </Screen>
      </Modal>
    </Screen>
  );
}
