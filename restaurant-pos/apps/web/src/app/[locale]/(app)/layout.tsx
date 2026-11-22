"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "@/i18n/navigation";
import { useEffect, useSyncExternalStore } from "react";
import AppLayout from "@/components/layout/AppLayout";
import api from "@/lib/api";
import type { AuthUser } from "@/store/authStore";

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export default function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useTranslations("common");
  const user = useAuthStore((state) => state.user);
  const userId = user?.id;
  const updateUser = useAuthStore((state) => state.updateUser);
  const router = useRouter();
  const mounted = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  // Role/permission changes take effect on the next page load without waiting
  // for the access token to expire or forcing a manual logout.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    api
      .get<{ user: AuthUser & { branchId?: string | null; branchName?: string | null } }>("/auth/me")
      .then(({ data }) => {
        if (!cancelled && data?.user) {
          updateUser({
            ...data.user,
            branchId: data.user.branchId ?? undefined,
            branchName: data.user.branchName ?? undefined,
          });
        }
      })
      .catch(() => {
        // The axios interceptor signs out on 401; other errors keep cached RBAC.
      });
    return () => {
      cancelled = true;
    };
  }, [userId, updateUser]);

  if (!mounted || !user) {
    return (
      <div
        role="status"
        aria-label={t("states.loading")}
        className="app-shell flex min-h-screen items-center justify-center bg-background"
      >
        <LoaderCircle size={20} className="animate-spin text-primary motion-reduce:animate-none" aria-hidden />
      </div>
    );
  }
  return <AppLayout>{children}</AppLayout>;
}
