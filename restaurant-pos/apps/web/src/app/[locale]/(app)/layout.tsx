"use client";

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
  const user = useAuthStore((state) => state.user);
  const router = useRouter();
  const mounted = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);

  if (!mounted || !user) return null;
  return <AppLayout>{children}</AppLayout>;
}
