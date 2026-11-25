"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@restaurant-pos/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { createQueryClient } from "@/lib/query/client";
import { requestPersistentStorage } from "@/lib/offline/cache";
import { applyThemeBuilder, useThemeBuilderStore } from "@/store/themeBuilderStore";
import { resolveTheme, useThemeModeAuthority, useThemeStore } from "@/store/themeStore";

export default function Providers({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const [queryClient] = useState(() => createQueryClient());
  const { preference, resolvedMode, applyPreference } = useThemeModeAuthority();
  const hydrateTheme = useThemeStore((state) => state.hydrate);
  const themeBuilderConfig = useThemeBuilderStore((state) => state.config);
  const themeBuilderPreview = useThemeBuilderStore((state) => state.previewConfig);
  const hydrateThemeBuilder = useThemeBuilderStore((state) => state.hydrate);

  useEffect(() => {
    hydrateTheme();
    hydrateThemeBuilder();
    void requestPersistentStorage();
  }, [hydrateTheme, hydrateThemeBuilder]);

  useEffect(() => {
    applyPreference(preference);
    applyThemeBuilder(themeBuilderPreview ?? themeBuilderConfig, resolvedMode);
  }, [preference, resolvedMode, applyPreference, themeBuilderConfig, themeBuilderPreview]);

  useEffect(() => {
    if (preference !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      applyPreference("system");
      applyThemeBuilder(themeBuilderPreview ?? themeBuilderConfig, resolveTheme("system"));
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference, applyPreference, themeBuilderConfig, themeBuilderPreview]);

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
