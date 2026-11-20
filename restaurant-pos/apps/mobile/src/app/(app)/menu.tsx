import { API_ROUTES } from "@restaurant-pos/configuration";
import { KITCHEN_STATIONS, type KitchenStation } from "@restaurant-pos/types";
import { menuItemSchema } from "@restaurant-pos/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Modal, Text, TextInput, View } from "react-native";
import { Badge, Button, Card, EmptyState, KeyValue, LoadingState, Screen, ScreenTitle, SearchField, Segmented } from "@/components/ui";
import { api } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { useCategories, useMenuItems } from "@/hooks/useApiQueries";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

export default function MenuScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors, radii } = useAppTheme();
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

  const rows = (menu.data ?? []).filter((item) => {
    const matchesCategory = categoryId === "all" || item.categoryId === categoryId;
    const query = search.trim().toLowerCase();
    return matchesCategory && (!query || item.name.toLowerCase().includes(query));
  });

  async function submit() {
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
      setFormError(t(parsed.error.issues[0]?.message ?? "validation.name.required"));
      return;
    }
    await createItem.mutateAsync({
      ...parsed.data,
      price: Number(price),
      cost: Number(cost),
    });
  }

  return (
    <Screen>
      <ScreenTitle
        title={t("menu.title")}
        action={<Button label={t("menu.addItem")} onPress={() => setShowForm(true)} />}
      />
      <SearchField value={search} onChangeText={setSearch} placeholder={t("pos.searchPlaceholder")} />
      <Segmented
        options={[
          { label: t("pos.all"), value: "all" },
          ...(categories.data ?? []).map((category) => ({
            label: locale === "ta" && category.nameTa ? category.nameTa : category.name,
            value: category.id,
          })),
        ]}
        value={categoryId}
        onChange={setCategoryId}
      />

      {menu.isLoading ? <LoadingState /> : null}
      {!menu.isLoading && rows.length === 0 ? <EmptyState message={t("common.states.noResults")} /> : null}

      {rows.map((item) => (
        <Card key={item.id}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.foreground, fontWeight: "700" }}>
                {locale === "ta" && item.nameTa ? item.nameTa : item.name}
              </Text>
              <Text style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 3 }}>
                {item.category?.name ?? ""} · {item.station ?? t("menu.stations.MAIN")}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 6 }}>
              <Text style={{ color: colors.foreground, fontWeight: "700" }}>
                {formatMoney(Math.round(Number(item.price) * 100), locale)}
              </Text>
              <Badge
                label={item.available ? t("menu.values.available") : t("menu.values.unavailable")}
                tone={item.available ? "success" : "danger"}
              />
            </View>
          </View>
          <KeyValue label={t("menu.fields.taxRate")} value={`${Number(item.taxRate)}%`} />
          <KeyValue label={t("menu.fields.prepTime")} value={`${item.prepTime ?? 0}`} />
        </Card>
      ))}

      <Modal visible={showForm} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowForm(false)}>
        <Screen>
          <ScreenTitle title={t("menu.addItem")} subtitle={t("menu.description")} />
          <TextInput value={name} onChangeText={setName} placeholder={t("common.labels.name")} placeholderTextColor={colors.mutedForeground} style={input(colors, radii.md)} />
          <TextInput value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder={t("menu.fields.price")} placeholderTextColor={colors.mutedForeground} style={input(colors, radii.md)} />
          <TextInput value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder={t("menu.fields.cost")} placeholderTextColor={colors.mutedForeground} style={input(colors, radii.md)} />
          <TextInput value={taxRate} onChangeText={setTaxRate} keyboardType="decimal-pad" placeholder={t("menu.taxPercent")} placeholderTextColor={colors.mutedForeground} style={input(colors, radii.md)} />
          <Segmented
            options={KITCHEN_STATIONS.map((value) => ({ label: t(`menu.stations.${value}`), value }))}
            value={station}
            onChange={setStation}
          />
          {formError ? <Text style={{ color: colors.destructive, marginBottom: 8 }}>{formError}</Text> : null}
          <Button label={t("common.actions.save")} onPress={() => void submit()} loading={createItem.isPending} />
          <View style={{ marginTop: 10 }}>
            <Button label={t("common.actions.cancel")} variant="ghost" onPress={() => setShowForm(false)} />
          </View>
        </Screen>
      </Modal>
    </Screen>
  );
}

function input(colors: { border: string; card: string; foreground: string; mutedForeground: string }, radius: number) {
  return {
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radius,
    color: colors.foreground,
    paddingHorizontal: 12,
    marginBottom: 10,
  };
}
