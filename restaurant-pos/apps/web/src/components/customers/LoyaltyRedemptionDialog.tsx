"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@restaurant-pos/ui";
import { DialogActions } from "@/components/common/DialogActions";
import api from "@/lib/api";
import {
  availablePoints,
  validateRedemption,
  type RedemptionError,
} from "@/lib/customers/loyalty";
import type { CustomerSummary } from "@/lib/customers/types";

const errorKeys: Record<RedemptionError, string> = {
  selectCustomer: "customers.redeem.errorSelect",
  invalidPoints: "customers.redeem.errorInvalid",
  nonPositivePoints: "customers.redeem.errorNonPositive",
  insufficientPoints: "customers.redeem.errorInsufficient",
};

interface Props {
  customers: CustomerSummary[];
  initialCustomerId?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function LoyaltyRedemptionDialog({
  customers,
  initialCustomerId,
  onClose,
  onSuccess,
}: Props) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [customerId, setCustomerId] = useState(initialCustomerId ?? "");
  const [points, setPoints] = useState("");
  const [validationError, setValidationError] = useState<RedemptionError | null>(null);

  const selected = customers.find((customer) => customer.id === customerId) ?? null;

  const redeem = useMutation({
    mutationFn: async (payload: { customerId: string; points: number }) =>
      (await api.post<CustomerSummary>(`/customers/${payload.customerId}/loyalty`, {
        points: payload.points,
        type: "REDEEM",
      })).data,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["customers"] }),
        queryClient.invalidateQueries({ queryKey: ["customers", customerId] }),
      ]);
      onSuccess();
      onClose();
    },
  });

  const submit = () => {
    const result = validateRedemption(points, selected);
    if (!result.ok) {
      setValidationError(result.error);
      return;
    }
    setValidationError(null);
    redeem.mutate({ customerId, points: result.payload.points });
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent closeLabel={t("common.actions.close")}>
        <DialogHeader>
          <DialogTitle>{t("customers.redeem.title")}</DialogTitle>
        </DialogHeader>

        <label className="flex flex-col gap-1 text-sm">
          {t("customers.fields.selectCustomer")}
          <select
            className="control-input"
            value={customerId}
            onChange={(event) => {
              setCustomerId(event.target.value);
              setValidationError(null);
            }}
          >
            <option value="">{t("customers.fields.selectCustomer")}</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
        </label>

        <div className="muted text-xs">
          {t("customers.redeem.available", { points: availablePoints(selected) })}
        </div>

        <label className="flex flex-col gap-1 text-sm">
          {t("customers.fields.loyaltyPoints")}
          <input
            type="number"
            min={1}
            step={1}
            className="control-input"
            value={points}
            onChange={(event) => {
              setPoints(event.target.value);
              setValidationError(null);
            }}
          />
        </label>

        {validationError && (
          <div className="text-xs" style={{ color: "var(--danger)" }} role="alert">
            {t(errorKeys[validationError])}
          </div>
        )}
        {redeem.isError && (
          <div className="text-xs" style={{ color: "var(--danger)" }} role="alert">
            {t("customers.redeem.errorFailed")}
          </div>
        )}

        <DialogActions
          cancelLabel={t("common.actions.cancel")}
          confirmLabel={t("customers.redeem.confirm")}
          onCancel={onClose}
          onConfirm={submit}
          disabled={redeem.isPending}
        />
      </DialogContent>
    </Dialog>
  );
}
