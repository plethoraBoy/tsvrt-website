import { MaterialCommunityIcons } from "@expo/vector-icons";
import { API_ROUTES } from "@restaurant-pos/configuration";
import { KITCHEN_STATIONS, type KitchenStation } from "@restaurant-pos/types";
import { menuItemSchema } from "@restaurant-pos/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { memo, useCallback, useMemo, useState } from "react";
import { FlatList, Modal, Text, View, type ListRenderItem } from "react-native";
import { Alert, Button, Card, Chip, EmptyState, ErrorState, Input, KeyValue, LoadingState, Screen, ScreenTitle, SearchField, Segmented } from "@/components/ui";
import { Can } from "@/components/designSystem";
import { ACTION_PERMISSIONS } from "@/lib/access";
import { api } from "@/lib/api";
import { resolveLocalizedError, translateKnownMessage } from "@/lib/messages";
import { formatMoney, formatQuantity } from "@/lib/money";
import { useCategories, useMenuItems, type MenuItemRecord } from "@/hooks/useApiQueries";
import { useAccess } from "@/providers/AccessProvider";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

const menuKeyExtractor = (item: MenuItemRecord) => item.id;

/** Memoized row so filtering and unrelated screen state do not re-render cards. */
const MenuRow = memo(function MenuRow({ item }: { item: MenuItemRecord }) {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const isTamil = locale.startsWith("ta");
  return (
    <Card>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10, minWidth: 0 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: colors.foreground, fontWeight: "700" }} numberOfLines={2}>
            {isTamil && item.nameTa ? item.nameTa : item.name}
          </Text>
          <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 3 }} numberOfLines={2}>
            {isTamil && item.category?.nameTa ? item.category.nameTa : (item.category?.name ?? "")} · {item.station ?? t("menu.stations.MAIN")}
          </Text>
        </View>
        <View style={{ alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
          <Text style={{ color: colors.foreground, fontWeight: "700" }} numberOfLines={1}>
            {formatMoney(Math.round(Number(item.price) * 100), locale)}
          </Text>
          <Chip
            label={item.available ? t("menu.values.available") : t("menu.values.unavailable")}
            tone={item.available ? "success" : "danger"}
            dot
          />
        </View>
      </View>
      <KeyValue label={t("menu.fields.taxRate")} value={`${formatQuantity(Number(item.taxRate), locale)}%`} />
      <KeyValue
        label={t("menu.fields.prepTime")}
        value={formatQuantity(Number(item.prepTime ?? 0), locale)}
      />
    </Card>
  );
});

export default function MenuScreen() {
  const t = useT();
  const { locale } = useLocale();
  const isTamil = locale.startsWith("ta");
  const { colors } = useAppTheme();
  const { can } = useAccess();
  const canManage = can(ACTION_PERMISSIONS.manageMenu);
  const queryClient = useQueryClient();
  const menu = useMenuItems();
  const categories = useCategories();

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [cost, setCost] = useState("0");
  const [taxRate, setTaxRate] = useState("5");
  const [station, setStation] = useState<KitchenStation>("MAIN");
  const [formError, setFormError] = useState<string | null>(null);

  const createItem = useMutation({
    mutationFn: (payload: unknown) => api.post(API_ROUTES.menuItems, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["menu-items"] });
      setShowForm(false);
      setName("");
      setPrice("");
    },
  });

  const rows = useMemo(
    () =>
      (menu.data ?? []).filter((item) => {
        const matchesCategory = categoryId === "all" || item.categoryId === categoryId;
        const query = search.trim().toLowerCase();
        return (
          matchesCategory &&
          (!query || `${item.name} ${item.nameTa ?? ""}`.toLowerCase().includes(query))
        );
      }),
    [menu.data, categoryId, search],
  );
  const categoryOptions = useMemo(
    () => [
      { label: t("pos.all"), value: "all" },
      ...(categories.data ?? []).map((category) => ({
        label: isTamil && category.nameTa ? category.nameTa : category.name,
        value: category.id,
      })),
    ],
    [categories.data, isTamil, t],
  );
  const renderItem = useCallback<ListRenderItem<MenuItemRecord>>(
    ({ item }) => <MenuRow item={item} />,
    [],
  );
  const header = useMemo(
    () => (
      <>
        <ScreenTitle
          title={t("menu.title")}
          subtitle={t("app.tagline")}
          eyebrow={t("app.name")}
          icon={<MaterialCommunityIcons name="silverware-fork-knife" size={22} color={colors.primary} />}
          action={
            <Can allowed={canManage}>
              <Button label={t("menu.addItem")} onPress={() => setShowForm(true)} />
            </Can>
          }
        />
        <SearchField value={search} onChangeText={setSearch} placeholder={t("pos.searchPlaceholder")} />
        <Segmented options={categoryOptions} value={categoryId} onChange={setCategoryId} variant="primary" />
        {menu.isLoading || categories.isLoading ? (
          <LoadingState label={t("common.states.loading")} />
        ) : null}
        {menu.isError ? (
          <ErrorState
            message={t("common.states.error")}
            description={t("common.states.offline")}
            retryLabel={t("common.actions.retry")}
            onRetry={() => void menu.refetch()}
          />
        ) : null}
        {categories.isError ? (
          <ErrorState
            message={t("common.states.error")}
            description={t("common.states.offline")}
            retryLabel={t("common.actions.retry")}
            onRetry={() => void categories.refetch()}
          />
        ) : null}
      </>
    ),
    [canManage, categories, categoryId, categoryOptions, colors.primary, menu, search, t],
  );
  const empty = useMemo(() => <EmptyState message={t("common.states.noResults")} />, [t]);

  async function submit() {
    if (!canManage) return;
    setFormError(null);
    const parsed = menuItemSchema.safeParse({
      categoryId: categoryId === "all" ? categories.data?.[0]?.id ?? "" : categoryId,
      name,
      priceMinor: Math.round(Number(price) * 100),
      costMinor: Math.round(Number(cost) * 100),
      isVeg: true,
      available: true,
      taxRate: Number(taxRate),
      station,
    });
    if (!parsed.success) {
      setFormError(
        translateKnownMessage(locale, parsed.error.issues[0]?.message, "validation.name.required"),
      );
      return;
    }
    try {
      await createItem.mutateAsync({
        ...parsed.data,
        price: Number(price),
        cost: Number(cost),
      });
    } catch (reason) {
      setFormError(resolveLocalizedError(locale, reason, "common.states.error"));
    }
  }

  return (
    <Screen scroll={false}>
      <FlatList
        data={rows}
        keyExtractor={menuKeyExtractor}
        renderItem={renderItem}
        initialNumToRender={10}
        windowSize={5}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
      <Modal visible={showForm} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowForm(false)}>
        <Screen keyboardAvoiding safeAreaEdges={["top", "bottom"]}>
          <ScreenTitle title={t("menu.addItem")} subtitle={t("menu.description")} />
          <Input label={t("common.labels.name")} value={name} onChangeText={setName} placeholder={t("common.labels.name")} invalid={Boolean(formError)} />
          <Input label={t("menu.fields.price")} value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder={t("menu.fields.price")} />
          <Input label={t("menu.fields.cost")} value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder={t("menu.fields.cost")} />
          <Input label={t("menu.taxPercent")} value={taxRate} onChangeText={setTaxRate} keyboardType="decimal-pad" placeholder={t("menu.taxPercent")} />
          <Segmented
            options={KITCHEN_STATIONS.map((value) => ({ label: t(`menu.stations.${value}`), value }))}
            value={station}
            onChange={setStation}
            variant="primary"
          />
          {formError ? <Alert tone="danger" title={formError} /> : null}
          <Button label={t("common.actions.save")} onPress={() => void submit()} loading={createItem.isPending} />
          <View style={{ marginTop: 10 }}>
            <Button label={t("common.actions.cancel")} variant="ghost" onPress={() => setShowForm(false)} />
          </View>
        </Screen>
      </Modal>
    </Screen>
  );
}
