"use client";

import { LoaderCircle } from "lucide-react";
import { Alert } from "@restaurant-pos/ui";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/store/authStore";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import AppLayout from "@/components/layout/AppLayout";
import api from "@/lib/api";
import { usePermissions } from "@/hooks/usePermissions";
import { findNavEntryForPath, navigationSections } from "@/config/navigation";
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
  const nav = useTranslations();
  const user = useAuthStore((state) => state.user);
  const userId = user?.id;
  const updateUser = useAuthStore((state) => state.updateUser);
  const router = useRouter();
  const pathname = usePathname();
  const { can, isSuperAdmin } = usePermissions();
  const mounted = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  // Client-side parity with the API permission guards: a mapped deep link must
  // not render for a role that cannot reach its screen.
  const guardedEntry = useMemo(() => findNavEntryForPath(pathname), [pathname]);
  const denied = Boolean(
    guardedEntry?.permission && !isSuperAdmin && !can(guardedEntry.permission),
  );
  const fallback = useMemo(() => {
    const entry = navigationSections
      .flatMap((section) => section.items)
      .find((item) => item.to && (!item.permission || can(item.permission)));
    return {
      to: entry?.to ?? "/login",
      label: entry ? nav(entry.labelKey) : nav("nav.dashboard"),
    };
  }, [can, nav]);

  // Landing on the root route must resolve to the first permitted screen.
  // Showing the denial panel there would strand roles without dashboard access
  // on a dead end after login, even though their own screens are available.
  const redirectDeniedLanding = denied && pathname === "/" && fallback.to !== "/";

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  useEffect(() => {
    if (!user || !redirectDeniedLanding) return;
    router.replace(fallback.to);
  }, [fallback.to, redirectDeniedLanding, router, user]);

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

  if (!mounted || !user || redirectDeniedLanding) {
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
  if (denied) {
    return (
      <div className="app-shell flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-4">
          <Alert tone="danger" title={t("noPermission")} />
          <Link
            href={fallback.to}
            className="btn-primary inline-flex min-h-10 items-center justify-center rounded-[var(--radius-md)] px-4 text-sm font-semibold"
          >
            {fallback.label}
          </Link>
        </div>
      </div>
    );
  }

  return <AppLayout>{children}</AppLayout>;
}
