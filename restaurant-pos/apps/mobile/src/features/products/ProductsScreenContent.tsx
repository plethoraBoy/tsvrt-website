import { MaterialCommunityIcons } from "@expo/vector-icons";
import { FlashList, type ListRenderItem } from "@shopify/flash-list";
import { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Badge, BottomSheet, Button, EmptyState, Input, SkeletonRow, Tabs, haptic } from "@/components/design-system";
import { BarCodeScanner } from "@/features/sell/BarCodeScanner";
import { findVariantBySku, type SellProduct } from "@/lib/api/products";
import { friendlyApiMessage } from "@/lib/api/errors";
import { formatMoney, formatQuantity } from "@/lib/money";
import { useAccess } from "@/providers/AccessProvider";
import { useLocale } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";
import { PRODUCT_SECTION_PERMISSIONS } from "@/features/settings/screenAccess";
import { useIngredientStock, useStockProducts } from "./hooks";
import type { StockRow } from "./stock";

type Section = "items" | "ingredients" | "lookup";

/** Quick stock view + SKU lookup, both gated by real backend grants. */
export function ProductsScreenContent() {
  const { colors } = useAppTheme();
  const { locale } = useLocale();
  const insets = useSafeAreaInsets();
  const { can } = useAccess();
  const canStock = can(PRODUCT_SECTION_PERMISSIONS.stock);
  const canLookup = can(PRODUCT_SECTION_PERMISSIONS.lookup);
  const productsQuery = useStockProducts();
  const stockQuery = useIngredientStock();
  const [section, setSection] = useState<Section>("items");
  const [sku, setSku] = useState("");
  const [scanning, setScanning] = useState(false);

  const sections = useMemo(() => {
    const options: { key: Section; label: string }[] = [];
    if (canLookup) {
      options.push({ key: "items", label: "Items" }, { key: "lookup", label: "Barcode lookup" });
    }
    if (canStock) options.push({ key: "ingredients", label: "Ingredient stock" });
    return options;
  }, [canLookup, canStock]);
  const active: Section | undefined = sections.find((option) => option.key === section)?.key ?? sections[0]?.key;

  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);
  const stockRows = useMemo(() => stockQuery.data ?? [], [stockQuery.data]);
  const lowStock = useMemo(() => stockRows.filter((row) => row.lowStock), [stockRows]);
  const match = useMemo(() => (sku.trim() ? findVariantBySku(products, sku) : null), [products, sku]);

  const renderProduct = useCallback<ListRenderItem<SellProduct>>(
    ({ item }) => (
      <View className="min-h-12 w-full flex-row items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-card-title font-semibold text-foreground" numberOfLines={1}>
            {item.name}
          </Text>
          <Text className="text-caption text-muted-foreground" numberOfLines={1}>
            {item.variants.length} {item.variants.length === 1 ? "variant" : "variants"}
            {item.variants.some((variant) => variant.sku) ? " · SKU labels enabled" : ""}
          </Text>
        </View>
        <View className="items-end gap-1">
          <Text className="text-price font-bold tabular-nums text-foreground">
            {formatMoney(item.priceMinor, locale)}
          </Text>
          <Badge label={item.available ? "Available" : "Unavailable"} tone={item.available ? "success" : "warning"} />
        </View>
      </View>
    ),
    [locale],
  );

  const renderStock = useCallback<ListRenderItem<StockRow>>(
    ({ item }) => (
      <View className="min-h-12 w-full flex-row items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-card-title font-semibold text-foreground" numberOfLines={1}>
            {item.name}
          </Text>
          <Text className="text-caption text-muted-foreground">
            Minimum {formatQuantity(item.minStock, locale)} {item.unit ?? ""}
          </Text>
        </View>
        <View className="items-end gap-1">
          <Text className="text-price font-bold tabular-nums text-foreground">
            {formatQuantity(item.quantity, locale)} {item.unit ?? ""}
          </Text>
          {item.lowStock ? <Badge label="Low stock" tone="warning" dot /> : null}
        </View>
      </View>
    ),
    [locale],
  );

  const productKey = useCallback((item: SellProduct) => item.id, []);
  const stockKey = useCallback((item: StockRow) => item.id, []);

  if (!active) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-4">
        <EmptyState
          title="Products aren't available"
          description="Your role needs menu.view or inventory.view to see this screen."
          icon={<MaterialCommunityIcons name="lock-outline" size={32} color={colors.mutedForeground} />}
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingBottom: Math.max(insets.bottom, 8) }}>
      <View className="gap-3 px-4 pt-4">
        <Text className="text-section-title font-bold text-foreground">Products & stock</Text>
        <Tabs options={sections} value={active} onChange={(value) => setSection(value)} label="Product sections" />
      </View>

      {active === "items" ? (
        <FlashList
          data={products}
          keyExtractor={productKey}
          renderItem={renderProduct}
          drawDistance={300}
          contentContainerStyle={{ padding: 16, flexGrow: 1 }}
          refreshControl={
            <RefreshControl refreshing={productsQuery.isFetching} onRefresh={() => void productsQuery.refetch()} />
          }
          ListHeaderComponent={
            <Text className="mb-2 text-caption text-muted-foreground">
              Prices from /menu-items · {products.length} items
            </Text>
          }
          ListEmptyComponent={
            productsQuery.isLoading ? (
              <View className="gap-2">
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
              </View>
            ) : productsQuery.isError ? (
              <EmptyState
                title="Couldn't load products"
                description={friendlyApiMessage(productsQuery.error)}
                actionLabel="Try again"
                onAction={() => void productsQuery.refetch()}
                tone="warning"
              />
            ) : (
              <EmptyState title="No menu items" description="Add items on the desktop app to see them here." />
            )
          }
        />
      ) : null}

      {active === "ingredients" ? (
        <FlashList
          data={stockRows}
          keyExtractor={stockKey}
          renderItem={renderStock}
          drawDistance={300}
          contentContainerStyle={{ padding: 16, flexGrow: 1 }}
          refreshControl={
            <RefreshControl refreshing={stockQuery.isFetching} onRefresh={() => void stockQuery.refetch()} />
          }
          ListHeaderComponent={
            <View className="mb-2 gap-1">
              <Text className="text-caption text-muted-foreground">
                Live ingredient stock from /ingredients/inventory · {stockRows.length} records
              </Text>
              {lowStock.length ? (
                <Badge label={`${lowStock.length} low stock`} tone="warning" dot accessibilityLabel={`${lowStock.length} ingredients low on stock`} />
              ) : null}
            </View>
          }
          ListEmptyComponent={
            stockQuery.isLoading ? (
              <View className="gap-2">
                <SkeletonRow />
                <SkeletonRow />
              </View>
            ) : stockQuery.isError ? (
              <EmptyState
                title="Couldn't load stock"
                description={friendlyApiMessage(stockQuery.error)}
                actionLabel="Try again"
                onAction={() => void stockQuery.refetch()}
                tone="warning"
              />
            ) : (
              <EmptyState title="No stock records" description="Ingredient levels appear here once stock is recorded." />
            )
          }
        />
      ) : null}

      {active === "lookup" ? (
        <ScrollView contentContainerStyle={{ gap: 16, padding: 16, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View className="gap-3">
            <Input
              label="SKU or barcode"
              value={sku}
              onChangeText={setSku}
              placeholder="e.g. DOSA-L"
              helperText="Matches MenuVariant.sku, ignoring case and spaces."
              endElement={
                <MaterialCommunityIcons name="barcode" size={20} color={colors.mutedForeground} />
              }
            />
            <Button
              label="Scan barcode"
              variant="outline"
              onPress={() => {
                haptic("selection");
                setScanning(true);
              }}
              iconLeft={<MaterialCommunityIcons name="barcode-scan" size={18} color={colors.foreground} />}
            />
          </View>

          {match ? (
            <View className="gap-2 rounded-2xl border border-success bg-surface p-4">
              <Badge label="Match found" tone="success" dot />
              <Text className="text-title font-bold text-foreground">{match.product.name}</Text>
              <Text className="text-body text-muted-foreground">
                {match.variant.name} · SKU {match.variant.sku}
              </Text>
              <Text className="text-price font-bold tabular-nums text-foreground">
                {formatMoney(match.product.priceMinor + match.variant.priceDeltaMinor, locale)}
              </Text>
            </View>
          ) : sku.trim() ? (
            <EmptyState
              title="No variant with that SKU"
              description="Try another code or scan the product label again."
              icon={<MaterialCommunityIcons name="barcode-off" size={30} color={colors.mutedForeground} />}
            />
          ) : (
            <EmptyState
              title="Look up a product"
              description="Type a variant SKU or scan a barcode to see its name and current price."
              icon={<MaterialCommunityIcons name="magnify" size={30} color={colors.mutedForeground} />}
            />
          )}
        </ScrollView>
      ) : null}

      <BottomSheet
        visible={scanning}
        onClose={() => setScanning(false)}
        title="Scan a product barcode"
        accessibilityLabel="Barcode lookup scanner"
        snapPoints={["65%"]}
      >
        {scanning ? (
          <BarCodeScanner
            onScan={(code) => {
              haptic("success");
              setSku(code);
              setScanning(false);
            }}
          />
        ) : null}
      </BottomSheet>
    </View>
  );
}
