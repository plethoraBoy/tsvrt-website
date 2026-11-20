"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import api from "@/lib/api";
import { splitDurationMinutes } from "@/lib/staff/attendance";
import { summarizeStaffPerformance } from "@/lib/staff/performance";
import type { AttendanceRecord, StaffUserRecord } from "@/lib/staff/types";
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
    return <div className="muted text-sm">{t("common.states.loading")}</div>;
  }

  if (staffQuery.isError || attendanceQuery.isError) {
    return <div className="text-sm">{t("common.states.error")}</div>;
  }

  const summary = summarizeStaffPerformance(staffQuery.data ?? [], attendanceQuery.data ?? []);

  return (
    <section className="space-y-3">
      <h2 className="section-title">{t("staff.sections.performance")}</h2>

      {summary.total === 0 && <div className="muted text-sm">{t("common.states.empty")}</div>}

      {summary.total > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <div className="stat-card">
              <div className="muted text-xs">{t("staff.performance.totalStaff")}</div>
              <div className="mt-1 text-xl font-bold">{summary.total}</div>
            </div>
            <div className="stat-card">
              <div className="muted text-xs">{t("staff.performance.activeStaff")}</div>
              <div className="mt-1 text-xl font-bold">{summary.active}</div>
            </div>
            <div className="stat-card">
              <div className="muted text-xs">{t("staff.performance.roles")}</div>
              <div className="mt-1 text-sm">{summary.roles.map((role) => `${role.role}: ${role.count}`).join(", ")}</div>
            </div>
          </div>

          <div className="card overflow-x-auto p-4">
            <table className="w-full text-left text-sm">
              <thead className="muted text-xs">
                <tr>
                  <th>{t("staff.performance.member")}</th>
                  <th>{t("common.labels.role")}</th>
                  <th>{t("staff.performance.shifts")}</th>
                  <th>{t("staff.performance.hoursLogged")}</th>
                </tr>
              </thead>
              <tbody>
                {summary.members.map((member) => (
                  <tr key={member.id} className="border-t" style={{ borderColor: "var(--border)" }}>
                    <td className="py-2">{member.name}</td>
                    <td>{member.role}</td>
                    <td>{member.sessions}</td>
                    <td>{t("staff.attendance.duration", splitDurationMinutes(member.minutes))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
