import { API_ROUTES } from "@restaurant-pos/configuration";
import {
  buildCartLine,
  buildOrderDraft,
  createOrderOfflineOperation,
  formatMinor,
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
import { useEffect, useMemo, useState } from "react";
import { Image, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  KeyValue,
  LoadingState,
  Screen,
  ScreenTitle,
  SearchField,
  Segmented,
  SectionTitle,
} from "@/components/ui";
import { SyncBanner } from "@/components/SyncBanner";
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
import { api } from "@/lib/api";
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
  const [draft, setDraft] = useState(() => minorToRupeeInput(minor));

  useEffect(() => {
    if (parseRupeesToMinor(draft) !== minor) setDraft(minorToRupeeInput(minor));
  }, [draft, minor]);

  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 8 }}>
      <Text style={{ color: colors.mutedForeground, fontSize: 13, flex: 1 }}>{label}</Text>
      <TextInput
        value={draft}
        onChangeText={(text) => {
          setDraft(text);
          onChange(parseRupeesToMinor(text));
        }}
        onBlur={() => setDraft(minorToRupeeInput(parseRupeesToMinor(draft)))}
        keyboardType="decimal-pad"
        placeholder="0.00"
        placeholderTextColor={colors.mutedForeground}
        style={{
          width: 88,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radii.sm,
          backgroundColor: colors.card,
          color: colors.foreground,
          paddingHorizontal: 8,
          paddingVertical: 6,
          textAlign: "right",
        }}
      />
    </View>
  );
}

export default function PosScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors, radii } = useAppTheme();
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
  const [customerSearch, setCustomerSearch] = useState("");
  const [customizing, setCustomizing] = useState<PosMenuItemView | null>(null);
  const [variantId, setVariantId] = useState<string | undefined>();
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [lineNotes, setLineNotes] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeError, setNoticeError] = useState(false);
  const [placing, setPlacing] = useState(false);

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
    if (!customizing) return;
    await cart.addLine(
      buildCartLine(customizing, { variantId, addonIds, quantity, notes: lineNotes }),
    );
    setCustomizing(null);
  }

  function onHold() {
    if (cart.hold()) showNotice(t("pos.messages.orderHeld"));
  }

  function onResume() {
    if (cart.resume()) showNotice(t("pos.messages.orderResumed"));
  }

  async function placeOrder() {
    if (!totals) return;

    const result = buildOrderDraft({
      branchId: branchId ?? branches.data?.[0]?.id ?? "default",
      orderType: cart.orderType,
      lines: cart.lines,
      tableId: cart.tableId,
      customerId: cart.customerId,
      notes: cart.notes,
      charges: cart.charges,
      serviceTaxRule: taxRule,
    });
    if (!result.ok) {
      showNotice(`${t("pos.messages.validationFailed")}: ${t(result.message)}`, true);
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
      await useOfflineStore.getState().enqueue(operation);
      await useLocalOrdersStore.getState().upsert(cached);
      await useNotificationStore.getState().add({
        title: t("notifications.orderCreated", { number: cached.orderNumber }),
        body: cached.orderNumber,
        kind: "order",
      });
      await cart.clear();
      showNotice(t("pos.messages.offlineQueued"));
    }

    setPlacing(true);
    try {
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
          title: t("notifications.orderCreated", { number: created.orderNumber }),
          body: created.orderNumber,
          kind: "order",
        });
        await queryClient.invalidateQueries({ queryKey: ["orders"] });
        await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
        await cart.clear();
        showNotice(t("pos.messages.orderPlaced"));
      } catch {
        await finishOffline();
      }
    } finally {
      setPlacing(false);
    }
  }

  return (
    <Screen scroll={false} style={{ paddingHorizontal: 12, paddingTop: 12 }}>
      <ScreenTitle title={t("pos.title")} subtitle={t("app.tagline")} />
      <SyncBanner />
      {notice ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            borderLeftWidth: 3,
            borderLeftColor: noticeError ? colors.destructive : colors.success,
            backgroundColor: colors.secondary,
            borderRadius: radii.md,
            paddingHorizontal: 10,
            paddingVertical: 8,
            marginBottom: 10,
          }}
        >
          <Text style={{ color: colors.foreground, fontSize: 13, flexShrink: 1 }}>{notice}</Text>
        </View>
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
          <Pressable onPress={onResume} hitSlop={8}>
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "700" }}>{t("pos.cart.resume")}</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={{ flexDirection: "row", gap: 10, flex: 1, minHeight: 0 }}>
        {/* Menu pane */}
        <View style={{ flex: 3, minWidth: 0 }}>
          <SearchField value={search} onChangeText={setSearch} placeholder={t("pos.searchPlaceholder")} />
          <Segmented
            options={[
              { label: t("pos.all"), value: "all" },
              ...(categories.data ?? []).map((category) => ({
                label: locale.startsWith("ta") && category.nameTa ? category.nameTa : category.name,
                value: category.id,
              })),
            ]}
            value={categoryId}
            onChange={setCategoryId}
          />
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {menu.isLoading ? <LoadingState /> : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, paddingBottom: 12 }}>
              {visibleItems.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => openCustomize(item)}
                  disabled={!item.available}
                  style={({ pressed }) => ({
                    flexBasis: "46%",
                    flexGrow: 1,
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
                  <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 15, marginTop: 8 }}>
                    {formatMinor(item.priceMinor, locale)}
                  </Text>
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
              {!menu.isLoading && visibleItems.length === 0 ? <EmptyState message={t("common.states.noResults")} /> : null}
            </View>
          </ScrollView>
        </View>

        {/* Cart pane */}
        <View style={{ flex: 2, minWidth: 0, borderLeftWidth: 1, borderLeftColor: colors.border, paddingLeft: 10 }}>
          <Text style={{ color: colors.foreground, fontWeight: "700", fontSize: 15, marginBottom: 8 }}>
            {t("pos.cart.title")}
          </Text>
          <Segmented
            options={ORDER_TYPES.map((type) => ({ label: t(ORDER_TYPE_LABEL_KEYS[type]), value: type }))}
            value={cart.orderType}
            onChange={(value) => void cart.setOrderType(value)}
          />
          {cart.orderType === "DINE_IN" ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {tables.map((table) => {
                  const selected = cart.tableId === table.id;
                  return (
                    <Pressable
                      key={table.id}
                      onPress={() => void cart.setTableId(selected ? undefined : table.id)}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: radii.sm,
                        backgroundColor: selected ? colors.primary : colors.card,
                        borderWidth: 1,
                        borderColor: selected ? colors.primary : colors.border,
                      }}
                    >
                      <Text style={{ color: selected ? colors.primaryForeground : colors.foreground, fontSize: 12 }}>
                        {table.number}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          ) : null}

          <View style={{ marginBottom: 10 }}>
            <Text style={{ color: colors.foreground, fontWeight: "600", fontSize: 13, marginBottom: 6 }}>
              {t("pos.cart.customer")}
            </Text>
            <TextInput
              value={customerSearch}
              onChangeText={setCustomerSearch}
              placeholder={t("pos.cart.searchCustomer")}
              placeholderTextColor={colors.mutedForeground}
              style={{
                height: 36,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radii.sm,
                backgroundColor: colors.card,
                color: colors.foreground,
                paddingHorizontal: 10,
                marginBottom: 6,
                fontSize: 13,
              }}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                {(customers.data ?? []).map((customer) => {
                  const selected = cart.customerId === customer.id;
                  return (
                    <Pressable
                      key={customer.id}
                      onPress={() => void cart.setCustomer({ id: customer.id, name: customer.name })}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: radii.sm,
                        backgroundColor: selected ? colors.primary : colors.card,
                        borderWidth: 1,
                        borderColor: selected ? colors.primary : colors.border,
                      }}
                    >
                      <Text style={{ color: selected ? colors.primaryForeground : colors.foreground, fontSize: 12 }}>
                        {customer.name}
                      </Text>
                    </Pressable>
                  );
                })}
                {!customers.isLoading && (customers.data ?? []).length === 0 ? (
                  <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>{t("pos.cart.noCustomer")}</Text>
                ) : null}
              </View>
            </ScrollView>
            {cart.customerName ? (
              <Text style={{ color: colors.primary, fontSize: 11, marginTop: 4 }}>{cart.customerName}</Text>
            ) : null}
          </View>

          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {cart.lines.length === 0 ? <EmptyState message={t("pos.cart.empty")} /> : null}
            {cart.lines.map((line) => (
              <View key={line.key} style={{ marginBottom: 10, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                  <Text style={{ color: colors.foreground, fontWeight: "600", flexShrink: 1 }} numberOfLines={1}>
                    {localizedItemName(line, locale)}
                  </Text>
                  <Text style={{ color: colors.foreground, fontWeight: "600" }}>
                    {formatMinor((line.unitPriceMinor + line.addonTotalMinor) * line.quantity, locale)}
                  </Text>
                </View>
                {line.variantName || line.addonNames.length > 0 ? (
                  <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 2 }} numberOfLines={2}>
                    {[line.variantName, ...line.addonNames].filter(Boolean).join(", ")}
                  </Text>
                ) : null}
                {line.notes ? (
                  <Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 3 }}>
                    {t("pos.cart.itemNotes")}: {line.notes}
                  </Text>
                ) : null}
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <Pressable onPress={() => void cart.changeQuantity(line.key, -1)} hitSlop={8}>
                      <Text style={{ color: colors.primary, fontSize: 22, lineHeight: 24 }}>−</Text>
                    </Pressable>
                    <Text style={{ color: colors.foreground, minWidth: 18, textAlign: "center" }}>{line.quantity}</Text>
                    <Pressable onPress={() => void cart.changeQuantity(line.key, 1)} hitSlop={8}>
                      <Text style={{ color: colors.primary, fontSize: 22, lineHeight: 24 }}>+</Text>
                    </Pressable>
                  </View>
                  <Pressable onPress={() => void cart.removeLine(line.key)} hitSlop={8}>
                    <Text style={{ color: colors.destructive, fontSize: 12 }}>{t("common.actions.delete")}</Text>
                  </Pressable>
                </View>
              </View>
            ))}

            <TextInput
              value={cart.notes}
              onChangeText={(value) => void cart.setNotes(value)}
              placeholder={t("pos.cart.notes")}
              placeholderTextColor={colors.mutedForeground}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radii.sm,
                color: colors.foreground,
                padding: 8,
                minHeight: 50,
                marginBottom: 12,
                textAlignVertical: "top",
              }}
              multiline
            />

            <SectionTitle title="Charges (₹)" />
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
                <KeyValue label={t("pos.cart.subtotal")} value={formatMinor(totals.subtotalMinor, locale)} />
                {totals.discountMinor > 0 ? (
                  <KeyValue label={t("pos.cart.discount")} value={`- ${formatMinor(totals.discountMinor, locale)}`} />
                ) : null}
                {totals.igstMinor > 0 ? (
                  <KeyValue label={`${t("pos.cart.tax")} (IGST)`} value={formatMinor(totals.igstMinor, locale)} />
                ) : (
                  <>
                    <KeyValue label={`${t("pos.cart.tax")} (CGST)`} value={formatMinor(totals.cgstMinor, locale)} />
                    <KeyValue label={`${t("pos.cart.tax")} (SGST)`} value={formatMinor(totals.sgstMinor, locale)} />
                  </>
                )}
                {totals.serviceChargeMinor > 0 ? (
                  <KeyValue label={t("pos.cart.serviceCharge")} value={formatMinor(totals.serviceChargeMinor, locale)} />
                ) : null}
                {totals.deliveryChargeMinor > 0 ? (
                  <KeyValue label={t("pos.cart.deliveryCharge")} value={formatMinor(totals.deliveryChargeMinor, locale)} />
                ) : null}
                <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 6 }} />
                <KeyValue label={t("pos.cart.grandTotal")} value={formatMinor(totals.totalMinor, locale)} />
              </Card>
            ) : null}
          </ScrollView>

          <View style={{ marginTop: 8, gap: 8 }}>
            <Button
              label={t("pos.cart.placeOrder")}
              onPress={() => void placeOrder()}
              disabled={!totals || placing}
              loading={placing}
            />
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

      <Modal
        visible={Boolean(customizing)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setCustomizing(null)}
      >
        <Screen>
          {customizing ? (
            <>
              <ScreenTitle title={localizedItemName(customizing, locale)} subtitle={t("pos.item.add")} />
              {preview ? (
                <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 18, marginBottom: 12 }}>
                  {formatMinor(preview.unitPriceMinor + preview.addonTotalMinor, locale)}
                </Text>
              ) : null}
              {availableVariants.length > 0 ? (
                <>
                  <SectionTitle title={t("pos.variant")} />
                  <Segmented
                    options={availableVariants.map((variant) => ({ label: variant.name, value: variant.id }))}
                    value={variantId ?? availableVariants[0]?.id ?? ""}
                    onChange={setVariantId}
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
                          <Pressable
                            key={addon.id}
                            onPress={() => toggleAddon(addon)}
                            disabled={!addon.available}
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              justifyContent: "space-between",
                              paddingVertical: 10,
                              opacity: addon.available ? 1 : 0.5,
                            }}
                          >
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 }}>
                              <View
                                style={{
                                  width: 18,
                                  height: 18,
                                  borderRadius: radii.sm,
                                  borderWidth: 1,
                                  borderColor: checked ? colors.primary : colors.border,
                                  backgroundColor: checked ? colors.primary : colors.card,
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                              >
                                {checked ? (
                                  <Text style={{ color: colors.primaryForeground, fontSize: 12, fontWeight: "700" }}>✓</Text>
                                ) : null}
                              </View>
                              <Text style={{ color: checked ? colors.primary : colors.foreground, flexShrink: 1 }} numberOfLines={2}>
                                {addon.name}
                              </Text>
                            </View>
                            <Text style={{ color: colors.mutedForeground }}>{formatMinor(addon.priceMinor, locale)}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </>
              ) : null}
              <SectionTitle title={t("common.labels.quantity")} />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 12 }}>
                <Pressable onPress={() => setQuantity((current) => Math.max(1, current - 1))} hitSlop={8}>
                  <Text style={{ color: colors.primary, fontSize: 28 }}>−</Text>
                </Pressable>
                <Text style={{ color: colors.foreground, fontSize: 18 }}>{quantity}</Text>
                <Pressable onPress={() => setQuantity((current) => current + 1)} hitSlop={8}>
                  <Text style={{ color: colors.primary, fontSize: 28 }}>+</Text>
                </Pressable>
              </View>
              <SectionTitle title={t("pos.cart.itemNotes")} />
              <TextInput
                value={lineNotes}
                onChangeText={setLineNotes}
                placeholder={t("pos.cart.itemNotes")}
                placeholderTextColor={colors.mutedForeground}
                multiline
                style={{
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radii.sm,
                  color: colors.foreground,
                  padding: 10,
                  minHeight: 60,
                  marginBottom: 16,
                  textAlignVertical: "top",
                }}
              />
              <Button label={t("pos.item.add")} onPress={() => void confirmAdd()} />
              <View style={{ marginTop: 10, marginBottom: 24 }}>
                <Button label={t("common.actions.cancel")} variant="ghost" onPress={() => setCustomizing(null)} />
              </View>
            </>
          ) : null}
        </Screen>
      </Modal>
    </Screen>
  );
}
