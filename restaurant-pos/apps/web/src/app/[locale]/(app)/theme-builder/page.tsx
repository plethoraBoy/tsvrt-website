"use client";

import { useLocale, useTranslations } from "next-intl";
import ThemeBuilder from "@/components/settings/ThemeBuilder";
import ThemeBuilderResponsivePreview from "@/components/settings/ThemeBuilderResponsivePreview";
import { builderLabel } from "@/components/settings/themeBuilderLabels";

export default function ThemeBuilderPage() {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <div className="mx-auto w-full max-w-[var(--layout-workspace-builder-max-width)] space-y-4">
      <header className="page-header">
        <div>
          <h1 className="page-title">{t("nav.themeBuilder")}</h1>
          <p className="mt-1 text-sm text-muted">{builderLabel(locale, "hint.customize")}</p>
        </div>
      </header>
      <ThemeBuilderResponsivePreview />
      <ThemeBuilder scope="builder" />
    </div>
  );
}
