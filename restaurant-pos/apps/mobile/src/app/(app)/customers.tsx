import { API_ROUTES } from "@restaurant-pos/configuration";
import { customerSchema } from "@restaurant-pos/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Modal, Text, TextInput, View } from "react-native";
import { Button, Card, EmptyState, KeyValue, LoadingState, Screen, ScreenTitle, SearchField } from "@/components/ui";
import { api } from "@/lib/api";
import { useCustomers } from "@/hooks/useApiQueries";
import { useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

export default function CustomersScreen() {
  const t = useT();
  const { colors, radii } = useAppTheme();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const customers = useCustomers(search);

  const createCustomer = useMutation({
    mutationFn: (payload: unknown) => api.post(API_ROUTES.customers, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["customers"] });
      setShowForm(false);
      setName("");
      setPhone("");
    },
  });

  async function submit() {
    setError(null);
    const parsed = customerSchema.safeParse({ name, phone: phone || undefined });
    if (!parsed.success) {
      setError(t(parsed.error.issues[0]?.message ?? "validation.name.required"));
      return;
    }
    await createCustomer.mutateAsync(parsed.data);
  }

  return (
    <Screen>
      <ScreenTitle
        title={t("customers.title")}
        action={<Button label={t("customers.addCustomer")} onPress={() => setShowForm(true)} />}
      />
      <SearchField value={search} onChangeText={setSearch} placeholder={t("common.actions.search")} />

      {customers.isLoading ? <LoadingState /> : null}
      {!customers.isLoading && (customers.data ?? []).length === 0 ? (
        <EmptyState message={t("common.states.noResults")} />
      ) : null}

      {(customers.data ?? []).map((customer) => (
        <Card key={customer.id}>
          <Text style={{ color: colors.foreground, fontSize: 16, fontWeight: "700" }}>{customer.name}</Text>
          <KeyValue label={t("common.labels.phone")} value={customer.phone ?? t("dashboard.none")} />
          <KeyValue label={t("common.labels.email")} value={customer.email ?? t("dashboard.none")} />
          <KeyValue
            label={t("customers.fields.loyaltyPoints")}
            value={t("customers.loyalty", { points: customer.loyaltyPoints ?? 0 })}
          />
        </Card>
      ))}

      <Modal visible={showForm} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowForm(false)}>
        <Screen>
          <ScreenTitle title={t("customers.addCustomer")} />
          <TextInput value={name} onChangeText={setName} placeholder={t("common.labels.name")} placeholderTextColor={colors.mutedForeground} style={field(colors, radii.md)} />
          <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder={t("common.labels.phone")} placeholderTextColor={colors.mutedForeground} style={field(colors, radii.md)} />
          {error ? <Text style={{ color: colors.destructive, marginBottom: 8 }}>{error}</Text> : null}
          <Button label={t("common.actions.save")} onPress={() => void submit()} loading={createCustomer.isPending} />
          <View style={{ marginTop: 10 }}>
            <Button label={t("common.actions.cancel")} variant="ghost" onPress={() => setShowForm(false)} />
          </View>
        </Screen>
      </Modal>
    </Screen>
  );
}

function field(colors: { border: string; card: string; foreground: string; mutedForeground: string }, radius: number) {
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
