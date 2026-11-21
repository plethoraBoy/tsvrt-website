"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "@/i18n/navigation";
import { useEffect, useSyncExternalStore } from "react";
import AppLayout from "@/components/layout/AppLayout";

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
  const router = useRouter();
  const mounted = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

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
