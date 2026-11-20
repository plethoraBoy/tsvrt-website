"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Star } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@restaurant-pos/ui";
import { DialogActions } from "@/components/common/DialogActions";
import api from "@/lib/api";
import { MAX_FEEDBACK_COMMENT_LENGTH, validateFeedback, type FeedbackError } from "@/lib/customers/feedback";
import type { CustomerFeedbackPayload, CustomerSummary } from "@/lib/customers/types";

const errorKeys: Record<FeedbackError, string> = {
  selectCustomer: "customers.feedback.errorSelect",
  invalidRating: "customers.feedback.errorRating",
  commentTooLong: "customers.feedback.errorComment",
};

const ratings = [1, 2, 3, 4, 5] as const;

interface Props {
  customers: CustomerSummary[];
  initialCustomerId?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function FeedbackDialog({
  customers,
  initialCustomerId,
  onClose,
  onSuccess,
}: Props) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [customerId, setCustomerId] = useState(initialCustomerId ?? "");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [validationError, setValidationError] = useState<FeedbackError | null>(null);

  const selected = customers.find((customer) => customer.id === customerId) ?? null;

  const saveFeedback = useMutation({
    mutationFn: async (payload: CustomerFeedbackPayload) =>
      (await api.post<{ id: string }>("/customers/feedback", payload)).data,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["customers", customerId] });
      onSuccess();
      onClose();
    },
  });

  const submit = () => {
    const result = validateFeedback(selected, rating, comment);
    if (!result.ok) {
      setValidationError(result.error);
      return;
    }
    setValidationError(null);
    saveFeedback.mutate(result.payload);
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
          <DialogTitle>{t("customers.feedback.title")}</DialogTitle>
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

        <div className="flex flex-col gap-1 text-sm">
          {t("customers.feedback.rating")}
          <div className="flex gap-1" role="group" aria-label={t("customers.feedback.rating")}>
            {ratings.map((value) => (
              <button
                key={value}
                type="button"
                aria-label={t("customers.feedback.ratingValue", { rating: value })}
                aria-pressed={rating === value}
                onClick={() => {
                  setRating(value);
                  setValidationError(null);
                }}
                className="rounded p-1"
                style={{ color: rating >= value ? "var(--accent)" : "var(--muted)" }}
              >
                <Star size={22} fill={rating >= value ? "currentColor" : "none"} aria-hidden />
              </button>
            ))}
          </div>
        </div>

        <label className="flex flex-col gap-1 text-sm">
          {t("customers.feedback.comment")}
          <textarea
            className="control-input min-h-20"
            value={comment}
            maxLength={MAX_FEEDBACK_COMMENT_LENGTH}
            onChange={(event) => {
              setComment(event.target.value);
              setValidationError(null);
            }}
          />
        </label>

        {validationError && (
          <div className="text-xs" style={{ color: "var(--danger)" }} role="alert">
            {t(errorKeys[validationError])}
          </div>
        )}
        {saveFeedback.isError && (
          <div className="text-xs" style={{ color: "var(--danger)" }} role="alert">
            {t("customers.feedback.errorFailed")}
          </div>
        )}

        <DialogActions
          cancelLabel={t("common.actions.cancel")}
          confirmLabel={t("common.actions.save")}
          onCancel={onClose}
          onConfirm={submit}
          disabled={saveFeedback.isPending}
        />
      </DialogContent>
    </Dialog>
  );
}
