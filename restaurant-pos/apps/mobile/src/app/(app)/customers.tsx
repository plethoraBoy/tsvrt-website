import { MaterialCommunityIcons } from "@expo/vector-icons";
import { API_ROUTES } from "@restaurant-pos/configuration";
import { customerSchema } from "@restaurant-pos/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Modal, Text, View } from "react-native";
import { Alert, Button, Card, EmptyState, ErrorState, Input, KeyValue, LoadingState, Screen, ScreenTitle, SearchField } from "@/components/ui";
import { Can } from "@/components/designSystem";
import { ACTION_PERMISSIONS } from "@/lib/access";
import { api } from "@/lib/api";
import { resolveLocalizedError, translateKnownMessage } from "@/lib/messages";
import { useCustomers } from "@/hooks/useApiQueries";
import { useAccess } from "@/providers/AccessProvider";
import { useLocale, useT } from "@/providers/LocaleProvider";
import { useAppTheme } from "@/providers/ThemeProvider";

export default function CustomersScreen() {
  const t = useT();
  const { locale } = useLocale();
  const { colors } = useAppTheme();
  const { can } = useAccess();
  const canManage = can(ACTION_PERMISSIONS.manageCustomers);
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
    if (!canManage) return;
    setError(null);
    const parsed = customerSchema.safeParse({ name, phone: phone || undefined });
    if (!parsed.success) {
      setError(
        translateKnownMessage(locale, parsed.error.issues[0]?.message, "validation.name.required"),
      );
      return;
    }
    try {
      await createCustomer.mutateAsync(parsed.data);
    } catch (reason) {
      setError(resolveLocalizedError(locale, reason, "common.states.error"));
    }
  }

  return (
    <Screen>
      <ScreenTitle
        title={t("customers.title")}
        subtitle={t("app.tagline")}
        eyebrow={t("app.name")}
        icon={<MaterialCommunityIcons name="account-group-outline" size={22} color={colors.primary} />}
        action={
          <Can allowed={canManage}>
            <Button label={t("customers.addCustomer")} onPress={() => setShowForm(true)} />
          </Can>
        }
      />
      <SearchField value={search} onChangeText={setSearch} placeholder={t("common.actions.search")} />

      {customers.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
      {customers.isError ? (
        <ErrorState
          message={t("common.states.error")}
          description={t("common.states.offline")}
          retryLabel={t("common.actions.retry")}
          onRetry={() => void customers.refetch()}
        />
      ) : null}
      {!customers.isLoading && !customers.isError && (customers.data ?? []).length === 0 ? (
        <EmptyState message={t("common.states.noResults")} />
      ) : null}

      {(customers.data ?? []).map((customer) => (
        <Card key={customer.id}>
          <Text style={{ color: colors.foreground, fontSize: 16, fontWeight: "700" }} numberOfLines={1}>
            {customer.name}
          </Text>
          <KeyValue label={t("common.labels.phone")} value={customer.phone ?? t("dashboard.none")} />
          <KeyValue label={t("common.labels.email")} value={customer.email ?? t("dashboard.none")} />
          <KeyValue
            label={t("customers.fields.loyaltyPoints")}
            value={t("customers.loyalty", { points: customer.loyaltyPoints ?? 0 })}
          />
        </Card>
      ))}

      <Modal visible={showForm} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowForm(false)}>
        <Screen keyboardAvoiding safeAreaEdges={["top", "bottom"]}>
          <ScreenTitle title={t("customers.addCustomer")} />
          <Input label={t("common.labels.name")} value={name} onChangeText={setName} placeholder={t("common.labels.name")} invalid={Boolean(error)} />
          <Input label={t("common.labels.phone")} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder={t("common.labels.phone")} />
          {error ? <Alert tone="danger" title={error} /> : null}
          <Button label={t("common.actions.save")} onPress={() => void submit()} loading={createCustomer.isPending} />
          <View style={{ marginTop: 10 }}>
            <Button label={t("common.actions.cancel")} variant="ghost" onPress={() => setShowForm(false)} />
          </View>
        </Screen>
      </Modal>
    </Screen>
  );
}
