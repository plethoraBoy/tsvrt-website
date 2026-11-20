"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Plus, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  useToast,
} from "@restaurant-pos/ui";
import api from "@/lib/api";
import FeedbackDialog from "@/components/customers/FeedbackDialog";
import LoyaltyRedemptionDialog from "@/components/customers/LoyaltyRedemptionDialog";
import { DialogActions } from "@/components/common/DialogActions";
import { SummaryCard } from "@/components/common/SummaryCard";
import type { CustomerSummary } from "@/lib/customers/types";

const emptyForm = { name: "", phone: "", email: "", address: "" };
const cardActionsClass = "flex flex-wrap gap-2 pt-2";
const fieldLabelClass = "text-xs font-semibold text-muted";

export default function CustomersPage() {
  const t = useTranslations();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [show, setShow] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [redeemFor, setRedeemFor] = useState<CustomerSummary | null>(null);
  const [feedbackFor, setFeedbackFor] = useState<CustomerSummary | null>(null);
  const [detailsFor, setDetailsFor] = useState<CustomerSummary | null>(null);

  const { data } = useQuery({
    queryKey: ["customers", search],
    queryFn: async () => (await api.get<CustomerSummary[]>("/customers", { params: { search } })).data,
  });

  const customers = data ?? [];

  const save = useMutation({
    mutationFn: async () => (await api.post<CustomerSummary>("/customers", form)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      setShow(false);
      setForm(emptyForm);
      toast({ title: t("common.states.success"), tone: "success" });
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{t("customers.title")}</h1>
        <button type="button" onClick={() => setShow(true)} className="btn-primary flex items-center gap-1">
          <Plus size={16} /> {t("customers.addCustomer")}
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-2.5" size={16} />
        <input
          className="control-input w-full pl-9"
          placeholder={t("common.actions.search")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {customers.map((customer) => (
          <SummaryCard key={customer.id}>
            <div className="font-medium">{customer.name}</div>
            <div className="muted text-xs">
              {customer.phone} | {customer.email}
            </div>
            <div className="text-xs">
              {t("customers.loyalty", { points: customer.loyaltyPoints || 0 })}
            </div>
            {customer.address && <div className="muted text-xs">{customer.address}</div>}
            <div className={cardActionsClass}>
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => setRedeemFor(customer)}
              >
                {t("customers.actions.redeem")}
              </button>
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => setFeedbackFor(customer)}
              >
                {t("customers.actions.giveFeedback")}
              </button>
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => setDetailsFor(customer)}
              >
                {t("customers.viewDetails")}
              </button>
            </div>
          </SummaryCard>
        ))}
      </div>

      <Dialog open={show} onOpenChange={setShow}>
        <DialogContent closeLabel={t("common.actions.close")}>
          <DialogHeader>
            <DialogTitle>{t("customers.addCustomer")}</DialogTitle>
          </DialogHeader>
          <input
            className="control-input"
            placeholder={t("common.labels.name")}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
          <input
            className="control-input"
            placeholder={t("common.labels.phone")}
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
          />
          <input
            className="control-input"
            placeholder={t("common.labels.email")}
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
          <input
            className="control-input"
            placeholder={t("common.labels.address")}
            value={form.address}
            onChange={(event) => setForm({ ...form, address: event.target.value })}
          />
          <DialogActions
            cancelLabel={t("common.actions.cancel")}
            confirmLabel={t("common.actions.save")}
            onCancel={() => setShow(false)}
            onConfirm={() => save.mutate()}
            disabled={save.isPending}
          />
        </DialogContent>
      </Dialog>

      {redeemFor ? (
        <LoyaltyRedemptionDialog
          customers={customers}
          initialCustomerId={redeemFor.id}
          onClose={() => setRedeemFor(null)}
          onSuccess={() =>
            toast({ title: t("customers.redeem.success"), tone: "success" })
          }
        />
      ) : null}

      {feedbackFor ? (
        <FeedbackDialog
          customers={customers}
          initialCustomerId={feedbackFor.id}
          onClose={() => setFeedbackFor(null)}
          onSuccess={() =>
            toast({ title: t("customers.feedback.success"), tone: "success" })
          }
        />
      ) : null}

      <Sheet
        open={detailsFor !== null}
        onOpenChange={(open) => {
          if (!open) setDetailsFor(null);
        }}
      >
        <SheetContent closeLabel={t("common.actions.close")}>
          <SheetHeader>
            <SheetTitle>{t("customers.details")}</SheetTitle>
            <SheetDescription>{detailsFor?.name}</SheetDescription>
          </SheetHeader>
          <dl className="space-y-3 text-sm">
            <div className="space-y-0.5">
              <dt className={fieldLabelClass}>{t("common.labels.phone")}</dt>
              <dd>{detailsFor?.phone || t("dashboard.none")}</dd>
            </div>
            <div className="space-y-0.5">
              <dt className={fieldLabelClass}>{t("common.labels.email")}</dt>
              <dd>{detailsFor?.email || t("dashboard.none")}</dd>
            </div>
            <div className="space-y-0.5">
              <dt className={fieldLabelClass}>{t("common.labels.address")}</dt>
              <dd>{detailsFor?.address || t("dashboard.none")}</dd>
            </div>
            <div className="space-y-0.5">
              <dt className={fieldLabelClass}>{t("customers.fields.loyaltyPoints")}</dt>
              <dd className="font-semibold tabular-nums">
                {detailsFor?.loyaltyPoints ?? 0}
              </dd>
            </div>
          </dl>
        </SheetContent>
      </Sheet>
    </div>
  );
}
