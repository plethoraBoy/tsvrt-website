"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Button, Field, Input, type DataTableColumn } from "@restaurant-pos/ui";
import { LocalizedDataTable as DataTable } from "@/components/common/LocalizedDataTable";
import api from "@/lib/api";
import { useDateTime } from "@/lib/format";
import { usePermissions } from "@/hooks/usePermissions";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/PageStates";
import { BusinessPageHeader } from "@/components/business/BusinessPageHeader";
import { formatAuditDetails } from "@/components/business/forms";
import type { AuditLogRecord } from "@/components/business/types";

interface AuditFilters {
  entity: string;
  entityId: string;
  take: string;
}

const emptyFilters: AuditFilters = { entity: "", entityId: "", take: "100" };

export default function AuditPage() {
  const t = useTranslations("business");
  const nav = useTranslations("nav");
  const common = useTranslations("common");
  const dateTime = useDateTime();
  const { can } = usePermissions();
  const canView = can("audit.view");

  const [draft, setDraft] = useState<AuditFilters>(emptyFilters);
  const [filters, setFilters] = useState<AuditFilters>(emptyFilters);

  const auditQuery = useQuery({
    queryKey: ["audit", filters],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (filters.entity.trim()) params.entity = filters.entity.trim();
      if (filters.entityId.trim()) params.entityId = filters.entityId.trim();
      const take = Number(filters.take);
      params.take = String(Number.isFinite(take) && take > 0 ? Math.min(take, 500) : 100);
      return (await api.get<AuditLogRecord[]>("/audit", { params })).data;
    },
    enabled: canView,
  });

  const logs = auditQuery.data ?? [];

  if (!canView) {
    return (
      <div className="mx-auto w-full max-w-[var(--layout-content-max-width)] space-y-5">
        <BusinessPageHeader title={nav("audit")} subtitle={t("audit.subtitle")} />
        <ErrorState label={common("states.error")} />
      </div>
    );
  }

  const columns: DataTableColumn<AuditLogRecord>[] = [
    {
      id: "action",
      header: t("audit.action"),
      cell: (entry) => <span className="font-medium text-foreground">{entry.action}</span>,
      value: (entry) => entry.action,
      sortable: true,
    },
    {
      id: "entity",
      header: t("audit.entity"),
      cell: (entry) => (
        <div className="min-w-0">
          <div>{entry.entity}</div>
          {entry.entityId ? <div className="text-xs text-muted">{entry.entityId}</div> : null}
        </div>
      ),
      value: (entry) => `${entry.entity} ${entry.entityId ?? ""}`,
      sortable: true,
    },
    {
      id: "user",
      header: t("common.customer"),
      cell: (entry) => entry.user?.name ?? entry.user?.email ?? entry.userId ?? "—",
      value: (entry) => entry.user?.name ?? entry.user?.email ?? entry.userId ?? "",
      sortable: true,
    },
    {
      id: "details",
      header: t("audit.details"),
      cell: (entry) => <span className="text-xs text-muted">{formatAuditDetails(entry.details)}</span>,
      value: (entry) => formatAuditDetails(entry.details),
    },
    {
      id: "createdAt",
      header: t("common.createdAt"),
      cell: (entry) => dateTime(entry.createdAt),
      value: (entry) => entry.createdAt,
      sortable: true,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[var(--layout-content-max-width)] space-y-5">
      <BusinessPageHeader title={nav("audit")} subtitle={t("audit.subtitle")} />

      <section className="panel">
        <div className="panel-header">
          <h2 className="section-title">{t("audit.title")}</h2>
          <span className="text-xs text-muted tabular-nums">{logs.length}</span>
        </div>
        <div className="panel-body space-y-4">
          <form
            className="grid gap-3 sm:grid-cols-[1fr_1fr_var(--layout-filter-actions-width)_auto] sm:items-end"
            onSubmit={(event) => {
              event.preventDefault();
              setFilters({ ...draft });
            }}
          >
            <Field label={t("audit.entity")} htmlFor="audit-entity">
              <Input
                id="audit-entity"
                value={draft.entity}
                placeholder={t("audit.entity")}
                onChange={(event) => setDraft({ ...draft, entity: event.target.value })}
              />
            </Field>
            <Field label={t("common.reference")} htmlFor="audit-entity-id">
              <Input
                id="audit-entity-id"
                value={draft.entityId}
                placeholder={t("common.reference")}
                onChange={(event) => setDraft({ ...draft, entityId: event.target.value })}
              />
            </Field>
            <Field label={t("common.key")} htmlFor="audit-take">
              <Input
                id="audit-take"
                type="number"
                min={1}
                max={500}
                value={draft.take}
                onChange={(event) => setDraft({ ...draft, take: event.target.value })}
              />
            </Field>
            <Button type="submit" variant="outline">
              <Search size={16} aria-hidden /> {common("actions.filter")}
            </Button>
          </form>

          {auditQuery.isLoading ? <LoadingState label={common("states.loading")} /> : null}
          {auditQuery.isError ? <ErrorState label={common("states.error")} /> : null}
          {!auditQuery.isLoading && !auditQuery.isError ? (
            logs.length ? (
              <DataTable<AuditLogRecord>
                data={logs}
                columns={columns}
                getRowId={(entry) => entry.id}
                ariaLabel={nav("audit")}
                emptyLabel={common("states.empty")}
                labels={{
                  search: common("actions.search"),
                  all: common("actions.select"),
                  showing: (from, to, total) => `${from}-${to} / ${total}`,
                  previousPage: common("actions.back"),
                  nextPage: common("actions.next"),
                }}
              />
            ) : (
              <EmptyState label={common("states.empty")} />
            )
          ) : null}
        </div>
      </section>
    </div>
  );
}
