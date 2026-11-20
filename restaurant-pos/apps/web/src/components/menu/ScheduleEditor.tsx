"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import {
  createSchedule,
  deleteSchedule,
  fetchBranches,
  fetchSchedules,
  updateSchedule,
  type SchedulePayload,
} from "@/lib/menu/api";
import { minuteToTime, timeToMinute } from "@/lib/menu/time";
import type { ApiSchedule } from "@/lib/menu/types";

const DAY_KEYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

const emptyDraft: SchedulePayload = {
  branchId: null,
  dayOfWeek: 1,
  startMinute: 9 * 60,
  endMinute: 17 * 60,
  enabled: true,
};

export function ScheduleEditor({ itemId }: { itemId: string }) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [edits, setEdits] = useState<Record<string, Partial<ApiSchedule>>>({});
  const [draft, setDraft] = useState<SchedulePayload>(emptyDraft);

  const { data } = useQuery({ queryKey: ["schedules", itemId], queryFn: () => fetchSchedules(itemId) });
  const { data: branches } = useQuery({ queryKey: ["branches"], queryFn: fetchBranches });

  const rows = (data ?? []).map((row) => ({ ...row, ...(edits[row.id] ?? {}) }));

  const invalidate = () => {
    setEdits({});
    queryClient.invalidateQueries({ queryKey: ["schedules", itemId] });
  };
  const create = useMutation({ mutationFn: (payload: SchedulePayload) => createSchedule(itemId, payload), onSuccess: invalidate });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<SchedulePayload> }) => updateSchedule(itemId, id, payload),
    onSuccess: invalidate,
  });
  const remove = useMutation({ mutationFn: (id: string) => deleteSchedule(itemId, id), onSuccess: invalidate });

  const patchRow = (id: string, patch: Partial<ApiSchedule>) => {
    setEdits((current) => ({ ...current, [id]: { ...(current[id] ?? {}), ...patch } }));
  };

  const saveRow = (row: ApiSchedule) => {
    update.mutate({
      id: row.id,
      payload: {
        branchId: row.branchId ?? null,
        dayOfWeek: row.dayOfWeek,
        startMinute: row.startMinute,
        endMinute: row.endMinute,
        enabled: row.enabled,
      },
    });
  };

  return (
    <section className="card space-y-3 p-4">
      <h2 className="font-semibold">{t("menu.sections.schedules")}</h2>

      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.id} className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--border)] p-2 md:grid-cols-6">
            <select
              className="control-input text-sm"
              value={row.dayOfWeek}
              onChange={(event) => patchRow(row.id, { dayOfWeek: Number(event.target.value) })}
              aria-label={t("menu.fields.day")}
            >
              {DAY_KEYS.map((key, index) => (
                <option key={key} value={index}>
                  {t(`menu.days.${key}`)}
                </option>
              ))}
            </select>
            <input
              className="control-input text-sm"
              type="time"
              value={minuteToTime(row.startMinute)}
              onChange={(event) => {
                const minute = timeToMinute(event.target.value);
                if (minute !== null) patchRow(row.id, { startMinute: minute });
              }}
              aria-label={t("common.labels.from")}
            />
            <input
              className="control-input text-sm"
              type="time"
              value={minuteToTime(row.endMinute)}
              onChange={(event) => {
                const minute = timeToMinute(event.target.value);
                if (minute !== null) patchRow(row.id, { endMinute: minute });
              }}
              aria-label={t("common.labels.to")}
            />
            <select
              className="control-input text-sm"
              value={row.branchId ?? ""}
              onChange={(event) => patchRow(row.id, { branchId: event.target.value || null })}
              aria-label={t("common.labels.branch")}
            >
              <option value="">{t("common.labels.allBranches")}</option>
              {(branches ?? []).map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={row.enabled}
                onChange={(event) => patchRow(row.id, { enabled: event.target.checked })}
              />
              {t("menu.fields.enabled")}
            </label>
            <div className="flex gap-1">
              <button type="button" className="btn-secondary text-sm" onClick={() => saveRow(row)}>
                {t("common.actions.save")}
              </button>
              <button
                type="button"
                onClick={() => remove.mutate(row.id)}
                aria-label={t("common.actions.delete")}
              >
                <Trash2 size={14} className="text-danger" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
        <select
          className="control-input text-sm"
          value={draft.dayOfWeek}
          onChange={(event) => setDraft({ ...draft, dayOfWeek: Number(event.target.value) })}
          aria-label={t("menu.fields.day")}
        >
          {DAY_KEYS.map((key, index) => (
            <option key={key} value={index}>
              {t(`menu.days.${key}`)}
            </option>
          ))}
        </select>
        <input
          className="control-input text-sm"
          type="time"
          value={minuteToTime(draft.startMinute)}
          onChange={(event) => {
            const minute = timeToMinute(event.target.value);
            if (minute !== null) setDraft({ ...draft, startMinute: minute });
          }}
          aria-label={t("common.labels.from")}
        />
        <input
          className="control-input text-sm"
          type="time"
          value={minuteToTime(draft.endMinute)}
          onChange={(event) => {
            const minute = timeToMinute(event.target.value);
            if (minute !== null) setDraft({ ...draft, endMinute: minute });
          }}
          aria-label={t("common.labels.to")}
        />
        <select
          className="control-input text-sm"
          value={draft.branchId ?? ""}
          onChange={(event) => setDraft({ ...draft, branchId: event.target.value || null })}
          aria-label={t("common.labels.branch")}
        >
          <option value="">{t("common.labels.allBranches")}</option>
          {(branches ?? []).map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={draft.enabled}
            onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })}
          />
          {t("menu.fields.enabled")}
        </label>
        <button
          type="button"
          className="btn-primary flex items-center justify-center gap-1 text-sm"
          disabled={draft.endMinute <= draft.startMinute}
          onClick={() => create.mutate(draft)}
        >
          <Plus size={14} /> {t("common.actions.add")}
        </button>
      </div>
    </section>
  );
}
