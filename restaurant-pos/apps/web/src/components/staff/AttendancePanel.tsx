"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import api from "@/lib/api";
import { useDateTime, useTime } from "@/lib/format";
import { findOpenAttendance, shiftDurationParts } from "@/lib/staff/attendance";
import type { AttendanceRecord } from "@/lib/staff/types";

interface Props {
  userId: string | undefined;
  records: AttendanceRecord[];
}

export default function AttendancePanel({ userId, records }: Props) {
  const t = useTranslations();
  const formatDateTime = useDateTime();
  const formatTime = useTime();
  const queryClient = useQueryClient();
  const openShift = userId ? findOpenAttendance(records, userId) : undefined;
  const mine = records.filter((record) => record.userId === userId).slice(0, 5);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["attendance"] });

  const clockIn = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Missing current user");
      return (await api.post<AttendanceRecord>("/users/attendance/clock-in", { userId })).data;
    },
    onSuccess: invalidate,
  });

  const clockOut = useMutation({
    mutationFn: async (attendanceId: string) =>
      (await api.post<AttendanceRecord>(`/users/attendance/${attendanceId}/clock-out`)).data,
    onSuccess: invalidate,
  });

  const pending = clockIn.isPending || clockOut.isPending;

  return (
    <section className="card space-y-3 p-4">
      <h2 className="section-title">{t("staff.sections.attendance")}</h2>

      {!userId && <div className="muted text-sm">{t("staff.attendance.notSignedIn")}</div>}

      {userId && openShift && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm">
            {t("staff.attendance.clockedIn", { time: formatTime(openShift.clockIn) })}
          </div>
          <button
            type="button"
            className="btn-secondary"
            disabled={pending}
            onClick={() => clockOut.mutate(openShift.id)}
          >
            {t("staff.fields.clockOut")}
          </button>
        </div>
      )}

      {userId && !openShift && (
        <button
          type="button"
          className="btn-primary"
          disabled={pending}
          onClick={() => clockIn.mutate()}
        >
          {t("staff.fields.clockIn")}
        </button>
      )}

      {(clockIn.isError || clockOut.isError) && (
        <div className="text-xs" style={{ color: "var(--danger)" }} role="alert">
          {t("staff.attendance.error")}
        </div>
      )}

      {mine.length > 0 && (
        <ul className="space-y-1 text-xs">
          {mine.map((record) => (
            <li key={record.id} className="flex justify-between gap-2">
              <span className="muted">{formatDateTime(record.clockIn)}</span>
              <span>{t("staff.attendance.duration", shiftDurationParts(record.clockIn, record.clockOut))}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
