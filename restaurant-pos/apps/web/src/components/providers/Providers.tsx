"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@restaurant-pos/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { applyTheme, useThemeStore } from "@/store/themeStore";

export default function Providers({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const [queryClient] = useState(() => new QueryClient());
  const theme = useThemeStore((state) => state.theme);
  const hydrateTheme = useThemeStore((state) => state.hydrate);

  useEffect(() => {
    hydrateTheme();
  }, [hydrateTheme]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider
        label={t("common.toast.label")}
        closeLabel={t("common.actions.close")}
      >
        {children}
      </ToastProvider>
    </QueryClientProvider>
  );
}
