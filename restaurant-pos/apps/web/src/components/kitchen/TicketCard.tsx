"use client";

import { AlertTriangle, CheckCircle, Clock, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  getElapsedMinutes,
  getStationKey,
  getStatusKey,
  getTicketStatus,
  isCriticallyDelayedTicket,
  isDelayedTicket,
  isPriorityTicket,
} from "@/lib/kitchen/tickets";
import type { KitchenTicket, KitchenTicketStatus } from "@/lib/kitchen/types";

interface TicketCardProps {
  ticket: KitchenTicket;
  now: number;
  updating: boolean;
  onUpdate: (ticket: KitchenTicket, status: KitchenTicketStatus) => void;
}

const statusTone: Record<string, string> = {
  NEW: "border-info/30 bg-info/10 text-info",
  ACCEPTED: "border-primary/30 bg-primary/10 text-primary",
  PREPARING: "border-accent/30 bg-accent/10 text-accent",
  READY: "border-success/30 bg-success/10 text-success",
  COMPLETED: "border-muted/30 bg-surface text-muted",
};

function toneFor(status: string): string {
  return statusTone[status] ?? "border-line bg-surface text-muted";
}

export default function TicketCard({
  ticket,
  now,
  updating,
  onUpdate,
}: TicketCardProps) {
  const t = useTranslations();
  const status = getTicketStatus(ticket);
  const statusKey = getStatusKey(ticket);
  const stationKey = getStationKey(ticket.station);
  const elapsed = getElapsedMinutes(now, ticket.createdAt);
  const delayed = isDelayedTicket(ticket, now);
  const critical = isCriticallyDelayedTicket(ticket, now);
  const priority = isPriorityTicket(ticket);
  const orderNumber = ticket.order?.orderNumber ?? ticket.orderId;
  const tableNumber = ticket.order?.table?.number;
  const stationLabel = t(`kitchen.stations.${stationKey}`);
  const statusLabel = t(`kitchen.status.${statusKey}`);

  const edgeTone = delayed || critical
    ? "border-l-danger"
    : priority
      ? "border-l-accent"
      : status === "READY"
        ? "border-l-success"
        : status === "NEW"
          ? "border-l-info"
          : "border-l-primary";

  return (
    <article
      className={`flex flex-col gap-3 rounded-card border border-l-4 bg-card p-3.5 shadow-card transition duration-200 hover:-translate-y-px hover:border-primary/40 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:shadow-card ${edgeTone}`}
      data-testid="kitchen-ticket"
      data-ticket-id={ticket.id}
      data-status={status}
      data-station={ticket.station}
      data-delayed={delayed ? "true" : "false"}
      data-priority={priority ? "true" : "false"}
      aria-label={t("kitchen.ticket.ariaLabel", {
        order: orderNumber,
        station: stationLabel,
        status: statusLabel,
      })}
      aria-busy={updating}
    >
      <div className="flex items-start justify-between gap-2 border-b border-line pb-2">
        <div className="min-w-0 space-y-1">
          <div className="text-base font-bold tabular-nums">
            {t("kitchen.labels.order", { number: orderNumber })}
          </div>
          {tableNumber !== null && tableNumber !== undefined ? (
            <div className="text-xs font-medium text-muted tabular-nums">
              {t("tables.table", { number: tableNumber })}
            </div>
          ) : null}
        </div>
        <div
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold tabular-nums ${
            delayed || critical
              ? "border-danger/30 bg-danger/10 text-danger"
              : "border-line bg-surface text-muted"
          }`}
        >
          <Clock size={12} aria-hidden="true" />
          <span className="sr-only">{t("kitchen.alerts.timer")}</span>
          <time dateTime={ticket.createdAt}>
            {t("kitchen.minutes", { count: elapsed })}
          </time>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-md bg-surface px-2 py-1 text-[11px] font-semibold text-foreground">
          {stationLabel}
        </span>
        <span className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${toneFor(status)}`}>
          {statusLabel}
        </span>
        {priority ? (
          <span className="inline-flex items-center gap-1 rounded-md border border-accent/30 bg-accent/10 px-2 py-1 text-[11px] font-semibold text-accent">
            <Star size={11} aria-hidden="true" /> {t("kitchen.alerts.priority")}
          </span>
        ) : null}
        {delayed ? (
          <span className="inline-flex items-center gap-1 rounded-md border border-danger/30 bg-danger/10 px-2 py-1 text-[11px] font-semibold text-danger">
            <AlertTriangle size={11} aria-hidden="true" />
            {t("kitchen.alerts.delayed")}
          </span>
        ) : null}
      </div>

      <ul className="divide-y divide-line/70 text-sm">
        {(ticket.order?.items ?? []).map((item) => (
          <li key={item.id} className="flex flex-wrap items-baseline gap-x-2 py-1.5">
            <span className="font-bold text-primary tabular-nums">
              {t("kitchen.labels.quantity", { count: item.quantity })}
            </span>
            <span className="font-medium">{item.menuItem?.name ?? ""}</span>
            {item.notes ? (
              <span className="text-xs text-muted">({item.notes})</span>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        {status === "NEW" ? (
          <button
            type="button"
            disabled={updating}
            onClick={() => onUpdate(ticket, "ACCEPTED")}
            className="btn-primary flex-1 px-3 py-2 text-xs"
            aria-label={t("kitchen.actions.accept")}
          >
            {t("kitchen.actions.accept")}
          </button>
        ) : null}
        {status === "ACCEPTED" ? (
          <button
            type="button"
            disabled={updating}
            onClick={() => onUpdate(ticket, "PREPARING")}
            className="btn-primary flex-1 px-3 py-2 text-xs"
            aria-label={t("kitchen.actions.start")}
          >
            {t("kitchen.actions.start")}
          </button>
        ) : null}
        {status === "ACCEPTED" || status === "PREPARING" ? (
          <button
            type="button"
            disabled={updating}
            onClick={() => onUpdate(ticket, "READY")}
            className="btn-secondary flex flex-1 items-center justify-center gap-1 px-3 py-2 text-xs text-accent hover:text-accent"
            aria-label={t("kitchen.actions.markReady")}
          >
            <CheckCircle size={14} aria-hidden="true" />
            {t("kitchen.actions.markReady")}
          </button>
        ) : null}
        {status === "READY" ? (
          <button
            type="button"
            disabled={updating}
            onClick={() => onUpdate(ticket, "COMPLETED")}
            className="btn-primary flex-1 px-3 py-2 text-xs"
            aria-label={t("kitchen.actions.complete")}
          >
            {t("kitchen.actions.complete")}
          </button>
        ) : null}
      </div>
    </article>
  );
}
