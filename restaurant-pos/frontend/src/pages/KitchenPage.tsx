import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { socket } from "../lib/socket";
import { useTranslation } from "react-i18next";
import { Clock, CheckCircle } from "lucide-react";
import { DataState, PageHeader } from "../components/ui/PageStates";

const actionClass =
  "inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold transition disabled:pointer-events-none disabled:opacity-50";

export default function KitchenPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const branchId = useAuthStore((s) => s.user?.branchId);
  const [station, setStation] = useState<string>("");
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["kitchen", branchId, station], queryFn: async () => (await api.get("/kitchen/tickets", { params: { branchId, station: station || undefined } })).data });

  const updateTicket = useMutation({
    mutationFn: async ({ id, status }: any) => (await api.patch(`/kitchen/tickets/${id}`, { status })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["kitchen"] }),
  });

  useEffect(() => {
    const handler = () => qc.invalidateQueries({ queryKey: ["kitchen"] });
    socket.on("order:new", handler);
    socket.on("ticket:updated", handler);
    return () => { socket.off("order:new", handler); socket.off("ticket:updated", handler); };
  }, [qc]);

  const stations = ["MAIN", "GRILL", "BEVERAGES", "DESSERTS", "BAKERY"];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.kitchen")}
        description={t("app.tagline", { defaultValue: "Live tickets for every station" })}
        actions={
          <div className="flex flex-wrap gap-2" aria-label="Stations">
            <button
              type="button"
              onClick={() => setStation("")}
              aria-pressed={!station}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                !station
                  ? "border-primary bg-primary text-primary-contrast shadow-card"
                  : "border-line bg-surface text-muted hover:border-primary hover:text-primary"
              }`}
            >
              All
            </button>
            {stations.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStation(s)}
                aria-pressed={station === s}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  station === s
                    ? "border-primary bg-primary text-primary-contrast shadow-card"
                    : "border-line bg-surface text-muted hover:border-primary hover:text-primary"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        }
      />

      {(isPending || isError) && (
        <DataState
          loading={isPending}
          error={isError}
          loadingLabel={t("common.states.loading", { defaultValue: "Loading…" })}
          errorLabel={t("kitchen.loadError", { defaultValue: "Could not load tickets" })}
          retryLabel={t("common.actions.confirm", { defaultValue: "Try again" })}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !isError && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(data || []).map((ticket: any) => {
            const order = ticket.order;
            const age = Math.floor((Date.now() - new Date(ticket.createdAt).getTime()) / 60000);
            return (
              <article
                key={ticket.id}
                className={`flex flex-col rounded-card border bg-card p-5 shadow-card ${
                  age > 15 ? "border-danger/50 shadow-lift" : "border-line"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="font-semibold text-foreground">
                    #{order?.orderNumber} {order?.table ? <span className="text-muted">Table {order.table.number}</span> : null}
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold tabular-nums ${
                    age > 15
                      ? "border-danger/30 bg-danger/10 text-danger"
                      : "border-line bg-surface text-muted"
                  }`}>
                    <Clock size={12} aria-hidden="true" /> {age}m
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="rounded-full bg-surface px-2 py-0.5 font-semibold uppercase tracking-wide">{ticket.station}</span>
                  <span className="font-medium">{ticket.status}</span>
                </div>
                <ul className="my-3 flex-1 space-y-2 border-y border-line py-3 text-sm">
                  {order?.items?.map((it: any) => (
                    <li key={it.id} className="flex items-start justify-between gap-3 text-foreground">
                      <span>
                        <span className="font-semibold tabular-nums">{it.quantity}x</span> {it.menuItem?.name}{" "}
                        {it.notes && <span className="text-xs italic text-muted">({it.notes})</span>}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  {ticket.status === "NEW" && (
                    <button
                      type="button"
                      onClick={() => updateTicket.mutate({ id: ticket.id, status: "ACCEPTED" })}
                      className={`${actionClass} bg-primary text-primary-contrast shadow-card hover:shadow-lift`}
                    >
                      Accept
                    </button>
                  )}
                  {ticket.status === "ACCEPTED" && (
                    <button
                      type="button"
                      onClick={() => updateTicket.mutate({ id: ticket.id, status: "PREPARING" })}
                      className={`${actionClass} border border-warning/30 bg-warning/15 text-warning hover:bg-warning/25`}
                    >
                      Start
                    </button>
                  )}
                  {(ticket.status === "PREPARING" || ticket.status === "ACCEPTED") && (
                    <button
                      type="button"
                      onClick={() => updateTicket.mutate({ id: ticket.id, status: "READY" })}
                      className={`${actionClass} bg-success text-primary-contrast shadow-card hover:shadow-lift`}
                    >
                      <CheckCircle size={14} aria-hidden="true" /> Ready
                    </button>
                  )}
                </div>
              </article>
            );
          })}
          {!data?.length && (
            <div className="md:col-span-2 xl:col-span-3">
              <DataState empty emptyLabel={t("common.states.noResults", { defaultValue: "Nothing found" })} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
