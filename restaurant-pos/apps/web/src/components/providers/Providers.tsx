"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@restaurant-pos/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { applyThemeBuilder, useThemeBuilderStore } from "@/store/themeBuilderStore";
import { applyTheme, resolveTheme, useThemeStore } from "@/store/themeStore";

export default function Providers({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const [queryClient] = useState(() => new QueryClient());
  const theme = useThemeStore((state) => state.theme);
  const hydrateTheme = useThemeStore((state) => state.hydrate);
  const themeBuilderConfig = useThemeBuilderStore((state) => state.config);
  const themeBuilderPreview = useThemeBuilderStore((state) => state.previewConfig);
  const hydrateThemeBuilder = useThemeBuilderStore((state) => state.hydrate);

  useEffect(() => {
    hydrateTheme();
    hydrateThemeBuilder();
  }, [hydrateTheme, hydrateThemeBuilder]);

  useEffect(() => {
    applyTheme(theme);
    applyThemeBuilder(themeBuilderPreview ?? themeBuilderConfig, resolveTheme(theme));
  }, [theme, themeBuilderConfig, themeBuilderPreview]);

  useEffect(() => {
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      applyTheme("system");
      applyThemeBuilder(themeBuilderPreview ?? themeBuilderConfig, resolveTheme("system"));
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme, themeBuilderConfig, themeBuilderPreview]);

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
