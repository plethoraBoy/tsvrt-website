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
import { EmptyState, ErrorState, LoadingState } from "@/components/common/PageStates";
import { findOpenAttendance } from "@/lib/staff/attendance";
import type { AttendanceRecord, BranchRecord, RoleRecord, StaffUserRecord } from "@/lib/staff/types";
import { useAuthStore } from "@/store/authStore";

export default function StaffPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [show, setShow] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    roleId: "",
    branchId: "",
  });

  const usersQuery = useQuery({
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
      setPasswordError("");
      setShow(false);
    },
  });

  const attendanceRecords = attendance ?? [];
  const users = usersQuery.data ?? [];

  return (
    <div className="mx-auto w-full max-w-[var(--layout-content-max-width)] space-y-5">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("staff.title")}</h1>
        </div>
        <button type="button" onClick={() => setShow(true)} className="btn-primary">
          <Plus size={16} aria-hidden="true" /> {t("staff.addMember")}
        </button>
      </div>

      <AttendancePanel userId={currentUserId} records={attendanceRecords} />

      <section className="panel">
        <div className="panel-header">
          <h2 className="section-title">{t("staff.performance.member")}</h2>
          <span className="text-xs text-muted tabular-nums">{users.length}</span>
        </div>
        <div className="panel-body space-y-3">
          {usersQuery.isLoading ? <LoadingState label={t("common.states.loading")} /> : null}
          {usersQuery.isError ? <ErrorState label={t("common.states.error")} /> : null}
          {!usersQuery.isLoading && !usersQuery.isError && users.length === 0 ? (
            <EmptyState label={t("common.states.empty")} />
          ) : null}
          {users.length > 0 ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("common.labels.name")}</th>
                    <th>{t("common.labels.role")}</th>
                    <th>{t("common.labels.branch")}</th>
                    <th>{t("common.labels.status")}</th>
                    <th>{t("staff.fields.attendance")}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const onShift = Boolean(findOpenAttendance(attendanceRecords, user.id));
                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="font-medium">{user.name}</div>
                          <div className="muted text-xs">{user.email}</div>
                        </td>
                        <td>{user.role?.name ?? ""}</td>
                        <td>{user.branch?.name || t("common.labels.allBranches")}</td>
                        <td>
                          <span className={user.active ? "status-badge status-success" : "status-badge status-danger"}>
                            {user.active ? t("common.labels.active") : t("common.labels.inactive")}
                          </span>
                        </td>
                        <td>
                          <span className={onShift ? "status-badge status-success" : "status-badge"}>
                            {onShift ? t("staff.attendance.onShift") : t("staff.attendance.offShift")}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      </section>

      <StaffPerformanceReport />

      <Dialog open={show} onOpenChange={setShow}>
        <DialogContent closeLabel={t("common.actions.close")}>
          <DialogHeader>
            <DialogTitle>{t("staff.addMember")}</DialogTitle>
          </DialogHeader>
          <label className="block">
            <span className="field-label">{t("common.labels.name")}</span>
            <input
              className="control-input"
              placeholder={t("common.labels.name")}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </label>
          <label className="block">
            <span className="field-label">{t("common.labels.email")}</span>
            <input
              className="control-input"
              placeholder={t("common.labels.email")}
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </label>
          <label className="block">
            <span className="field-label">{t("common.labels.password")}</span>
            <input
              className="control-input"
              type="password"
              placeholder={t("common.labels.password")}
              minLength={8}
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => {
                setPasswordError("");
                setForm({ ...form, password: event.target.value });
              }}
            />
            {passwordError ? (
              <span role="alert" className="field-help text-danger">{passwordError}</span>
            ) : null}
          </label>
          <label className="block">
            <span className="field-label">{t("common.labels.role")}</span>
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
          </label>
          <label className="block">
            <span className="field-label">{t("common.labels.branch")}</span>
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
          </label>
          <DialogActions
            cancelLabel={t("common.actions.cancel")}
            confirmLabel={t("common.actions.save")}
            onCancel={() => setShow(false)}
            onConfirm={() => {
              if (form.password.length < 8) {
                setPasswordError(t("validation.password.min"));
                return;
              }
              setPasswordError("");
              save.mutate();
            }}
            disabled={save.isPending}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
