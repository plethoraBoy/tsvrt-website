import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";
import { useAuthStore } from "../store/authStore";
import { socket } from "../lib/socket";
import { useTranslation } from "react-i18next";
import { Clock, CheckCircle } from "lucide-react";
import { DataState, PageHeader } from "../components/ui/PageStates";
import { useNow } from "../hooks/useNow";
import { localizeEnum } from "../lib/localizeEnum";

const actionClass =
  "inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold transition disabled:pointer-events-none disabled:opacity-50";

const stationKeys: Record<string, string> = {
  MAIN: "kitchen.stations.main",
  GRILL: "kitchen.stations.grill",
  BEVERAGES: "kitchen.stations.beverages",
  DESSERTS: "kitchen.stations.desserts",
  BAKERY: "kitchen.stations.bakery",
};

export default function KitchenPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const branchId = useAuthStore((s) => s.user?.branchId);
  const now = useNow();
  const [station, setStation] = useState<string>("");
  const { data, isPending, error, refetch } = useQuery({ queryKey: ["kitchen", branchId, station], queryFn: async () => (await api.get("/kitchen/tickets", { params: { branchId, station: station || undefined } })).data });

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
  const stationLabel = (value: string) => {
    const key = stationKeys[value];
    return key ? t(key) : value;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("nav.kitchen")}
        description={t("kitchen.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2" aria-label={t("kitchen.filters.stationLabel")}>
            <button
              type="button"
              onClick={() => setStation("")}
              aria-pressed={!station}
              className="chip"
            >
              {t("kitchen.all")}
            </button>
            {stations.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStation(s)}
                aria-pressed={station === s}
                className="chip"
              >
                {stationLabel(s)}
              </button>
            ))}
          </div>
        }
      />

      {(isPending || error) && (
        <DataState
          loading={isPending}
          error={error}
          loadingLabel={t("kitchen.loading")}
          onRetry={() => void refetch()}
        />
      )}

      {!isPending && !error && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(data || []).map((ticket: any) => {
            const order = ticket.order;
            const age = Math.floor((now - new Date(ticket.createdAt).getTime()) / 60000);
            const localizedStation = stationLabel(ticket.station);
            const localizedStatus = localizeEnum(t, "kitchen.status", ticket.status);
            return (
              <article
                key={ticket.id}
                aria-label={t("kitchen.ticket.ariaLabel", {
                  order: order?.orderNumber ?? "",
                  station: localizedStation,
                  status: localizedStatus,
                })}
                className={`flex flex-col rounded-card border bg-card p-5 shadow-card ${
                  age > 15 ? "border-danger/50 shadow-lift" : "border-line"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="font-semibold text-foreground">
                    {t("kitchen.labels.order", { number: order?.orderNumber ?? "" })}{" "}
                    {order?.table ? (
                      <span className="text-muted">{t("tables.table", { number: order.table.number })}</span>
                    ) : null}
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold tabular-nums ${
                    age > 15
                      ? "border-danger/30 bg-danger/10 text-danger"
                      : "border-line bg-surface text-muted"
                  }`}>
                    <Clock size={12} aria-hidden="true" /> {t("kitchen.minutes", { count: age })}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="status-badge uppercase tracking-wide">{localizedStation}</span>
                  <span className="font-medium">{localizedStatus}</span>
                </div>
                <ul className="my-3 flex-1 space-y-2 border-y border-line py-3 text-sm">
                  {order?.items?.map((it: any) => (
                    <li key={it.id} className="flex items-start justify-between gap-3 text-foreground">
                      <span>
                        <span className="font-semibold tabular-nums">
                          {t("kitchen.labels.quantity", { count: it.quantity })}
                        </span>{" "}
                        {it.menuItem?.name}{" "}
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
                      {t("kitchen.actions.accept")}
                    </button>
                  )}
                  {ticket.status === "ACCEPTED" && (
                    <button
                      type="button"
                      onClick={() => updateTicket.mutate({ id: ticket.id, status: "PREPARING" })}
                      className={`${actionClass} border border-warning/30 bg-warning/15 text-warning hover:bg-warning/25`}
                    >
                      {t("kitchen.actions.start")}
                    </button>
                  )}
                  {(ticket.status === "PREPARING" || ticket.status === "ACCEPTED") && (
                    <button
                      type="button"
                      onClick={() => updateTicket.mutate({ id: ticket.id, status: "READY" })}
                      className={`${actionClass} bg-success text-primary-contrast shadow-card hover:shadow-lift`}
                    >
                      <CheckCircle size={14} aria-hidden="true" /> {t("kitchen.actions.markReady")}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
          {!data?.length && (
            <div className="md:col-span-2 xl:col-span-3">
              <DataState empty emptyLabel={t("kitchen.empty")} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
