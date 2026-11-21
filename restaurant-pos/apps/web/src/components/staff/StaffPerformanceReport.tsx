"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import api from "@/lib/api";
import { splitDurationMinutes } from "@/lib/staff/attendance";
import { summarizeStaffPerformance } from "@/lib/staff/performance";
import type { AttendanceRecord, StaffUserRecord } from "@/lib/staff/types";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/PageStates";
import { useAuthStore } from "@/store/authStore";

export default function StaffPerformanceReport() {
  const t = useTranslations();
  const branchId = useAuthStore((state) => state.user?.branchId);

  const staffQuery = useQuery({
    queryKey: ["staffReport", branchId],
    queryFn: async () =>
      (await api.get<StaffUserRecord[]>("/reports/staff", { params: { branchId } })).data,
  });

  const attendanceQuery = useQuery({
    queryKey: ["attendance"],
    queryFn: async () => (await api.get<AttendanceRecord[]>("/users/attendance")).data,
  });

  if (staffQuery.isLoading || attendanceQuery.isLoading) {
    return <LoadingState label={t("common.states.loading")} />;
  }

  if (staffQuery.isError || attendanceQuery.isError) {
    return <ErrorState label={t("common.states.error")} />;
  }

  const summary = summarizeStaffPerformance(staffQuery.data ?? [], attendanceQuery.data ?? []);

  return (
    <section className="space-y-3">
      <div className="page-header">
        <h2 className="section-title">{t("staff.sections.performance")}</h2>
      </div>

      {summary.total === 0 && <EmptyState label={t("common.states.empty")} />}

      {summary.total > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <div className="stat-card">
              <div className="eyebrow">{t("staff.performance.totalStaff")}</div>
              <div className="metric-value">{summary.total}</div>
            </div>
            <div className="stat-card">
              <div className="eyebrow">{t("staff.performance.activeStaff")}</div>
              <div className="metric-value">{summary.active}</div>
            </div>
            <div className="stat-card">
              <div className="eyebrow">{t("staff.performance.roles")}</div>
              <div className="mt-2 text-sm text-foreground">
                {summary.roles.map((role) => `${role.role}: ${role.count}`).join(", ")}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("staff.performance.member")}</th>
                    <th>{t("common.labels.role")}</th>
                    <th>{t("staff.performance.shifts")}</th>
                    <th>{t("staff.performance.hoursLogged")}</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.members.map((member) => (
                    <tr key={member.id}>
                      <td className="font-medium">{member.name}</td>
                      <td>{member.role}</td>
                      <td className="tabular-nums">{member.sessions}</td>
                      <td className="tabular-nums">
                        {t("staff.attendance.duration", splitDurationMinutes(member.minutes))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
