"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronsRight, Palette } from "lucide-react";
import {
  Badge,
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@restaurant-pos/ui";
import ThemeBuilder from "@/components/settings/ThemeBuilder";
import { builderLabel } from "@/components/settings/themeBuilderLabels";

export default function ThemeBuilderDrawer() {
  const t = useTranslations();
  const locale = useLocale();
  const label = (key: string) => builderLabel(locale, key);
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setCollapsed(false);
        }}
      >
        <SheetTrigger asChild>
          <button
            type="button"
            className="btn-ghost h-9 gap-2 px-2 sm:px-3"
            aria-label={t("themeBuilder.open")}
          >
            <Palette size={18} aria-hidden />
            <span className="hidden text-xs font-medium lg:inline">{t("themeBuilder.title")}</span>
          </button>
        </SheetTrigger>
        <SheetContent
          side="right"
          closeLabel={t("common.actions.close")}
          overlayClassName="theme-builder-overlay"
          data-collapsed={collapsed ? "true" : "false"}
          className="theme-builder-sheet gap-0 p-0"
        >
          {collapsed ? (
            <>
              <SheetTitle className="sr-only">{t("themeBuilder.title")}</SheetTitle>
              <SheetDescription className="sr-only">{t("themeBuilder.subtitle")}</SheetDescription>
              <button
                type="button"
                className="theme-builder-rail"
                aria-label={label("action.expand")}
                title={label("action.expand")}
                onClick={() => setCollapsed(false)}
              >
                <Palette size={18} aria-hidden />
                <span>{t("themeBuilder.title")}</span>
              </button>
            </>
          ) : (
            <>
              <SheetHeader className="theme-builder-header shrink-0 border-b border-line px-5 py-4 pr-12">
                <div className="flex min-w-0 items-center gap-2">
                  <Palette size={18} className="shrink-0 text-primary" aria-hidden />
                  <SheetTitle className="min-w-0 truncate text-base">{t("themeBuilder.title")}</SheetTitle>
                  <button
                    type="button"
                    className="theme-builder-collapse ml-auto"
                    aria-label={label("action.collapse")}
                    title={label("action.collapse")}
                    onClick={() => setCollapsed(true)}
                  >
                    <ChevronsRight size={16} aria-hidden />
                  </button>
                </div>
                <SheetDescription className="truncate">{t("themeBuilder.subtitle")}</SheetDescription>
              </SheetHeader>

              <div className="theme-builder-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
                <ThemeBuilder />
              </div>

              <SheetFooter className="theme-builder-footer shrink-0 items-center justify-between border-t border-line px-5 py-3">
                <Badge tone="success" variant="dot">
                  {t("themeBuilder.saved")}
                </Badge>
                <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>
                  {t("common.actions.close")}
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      {!open ? (
        <button
          type="button"
          className="theme-builder-floating"
          aria-label={label("action.floating")}
          title={label("action.floating")}
          onClick={() => {
            setCollapsed(false);
            setOpen(true);
          }}
        >
          <Palette size={18} aria-hidden />
        </button>
      ) : null}
    </>
  );
}
