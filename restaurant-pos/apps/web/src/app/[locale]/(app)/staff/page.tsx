"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@restaurant-pos/ui";
import api from "@/lib/api";
import AttendancePanel from "@/components/staff/AttendancePanel";
import StaffPerformanceReport from "@/components/staff/StaffPerformanceReport";
import { DialogActions } from "@/components/common/DialogActions";
import { SummaryCard } from "@/components/common/SummaryCard";
import { findOpenAttendance } from "@/lib/staff/attendance";
import type { AttendanceRecord, BranchRecord, RoleRecord, StaffUserRecord } from "@/lib/staff/types";
import { useAuthStore } from "@/store/authStore";

export default function StaffPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "password123",
    roleId: "",
    branchId: "",
  });

  const { data: users } = useQuery({
    queryKey: ["users"],
    queryFn: async () => (await api.get<StaffUserRecord[]>("/users")).data,
  });
  const { data: roles } = useQuery({
    queryKey: ["roles"],
    queryFn: async () => (await api.get<RoleRecord[]>("/users/roles")).data,
  });
  const { data: branches } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => (await api.get<BranchRecord[]>("/branches")).data,
  });
  const { data: attendance } = useQuery({
    queryKey: ["attendance"],
    queryFn: async () => (await api.get<AttendanceRecord[]>("/users/attendance")).data,
  });

  const save = useMutation({
    mutationFn: async () => (await api.post<StaffUserRecord>("/users", form)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setShow(false);
    },
  });

  const attendanceRecords = attendance ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{t("staff.title")}</h1>
        <button type="button" onClick={() => setShow(true)} className="btn-primary flex items-center gap-1">
          <Plus size={16} /> {t("staff.addMember")}
        </button>
      </div>

      <AttendancePanel userId={currentUserId} records={attendanceRecords} />

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {(users ?? []).map((user) => (
          <SummaryCard key={user.id}>
            <div className="font-medium">{user.name}</div>
            <div className="muted text-xs">{user.email}</div>
            <div className="text-xs">
              {user.role?.name} | {user.branch?.name || t("common.labels.allBranches")}
            </div>
            <div
              className="text-xs"
              style={{ color: user.active ? "var(--accent)" : "var(--danger)" }}
            >
              {user.active ? t("common.labels.active") : t("common.labels.inactive")}
            </div>
            <div className="muted text-xs">
              {findOpenAttendance(attendanceRecords, user.id)
                ? t("staff.attendance.onShift")
                : t("staff.attendance.offShift")}
            </div>
          </SummaryCard>
        ))}
      </div>

      <StaffPerformanceReport />

      <Dialog open={show} onOpenChange={setShow}>
        <DialogContent closeLabel={t("common.actions.close")}>
          <DialogHeader>
            <DialogTitle>{t("staff.addMember")}</DialogTitle>
          </DialogHeader>
          <input
            className="control-input"
            placeholder={t("common.labels.name")}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
          <input
            className="control-input"
            placeholder={t("common.labels.email")}
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
          <input
            className="control-input"
            placeholder={t("common.labels.password")}
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <select
            className="control-input"
            value={form.roleId}
            onChange={(event) => setForm({ ...form, roleId: event.target.value })}
          >
            <option value="">{t("staff.selectRole")}</option>
            {(roles ?? []).map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
          <select
            className="control-input"
            value={form.branchId}
            onChange={(event) => setForm({ ...form, branchId: event.target.value })}
          >
            <option value="">{t("common.labels.allBranches")}</option>
            {(branches ?? []).map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </select>
          <DialogActions
            cancelLabel={t("common.actions.cancel")}
            confirmLabel={t("common.actions.save")}
            onCancel={() => setShow(false)}
            onConfirm={() => save.mutate()}
            disabled={save.isPending}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
