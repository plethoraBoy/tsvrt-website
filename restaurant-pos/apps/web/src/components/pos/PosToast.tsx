"use client";

import { CloseButton } from "@restaurant-pos/ui";
import { CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

export type PosToastTone = "success" | "error" | "info";

export interface PosToastMessage {
  id: number;
  tone: PosToastTone;
  text: string;
}

const toneStyles: Record<PosToastTone, string> = {
  success: "border-l-success",
  error: "border-l-danger",
  info: "border-l-info",
};

export default function PosToast({
  message,
  onDismiss,
}: {
  message: PosToastMessage | null;
  onDismiss: () => void;
}) {
  const t = useTranslations();
  if (!message) return null;

  const Icon =
    message.tone === "success" ? CheckCircle2 : message.tone === "error" ? TriangleAlert : Info;

  return (
    <div
      className={cn(
        "fixed bottom-5 right-5 z-[var(--z-toast)] flex max-w-[var(--layout-toast-max-width)] items-center gap-3 rounded-[var(--radius-lg)] border border-line border-l-4 bg-card px-4 py-3 text-foreground shadow-card",
        toneStyles[message.tone],
      )}
      role="status"
      aria-live="polite"
    >
      <Icon size={18} aria-hidden className="shrink-0 text-muted" />
      <span className="min-w-0 flex-1 text-sm font-semibold">{message.text}</span>
      <CloseButton
        size="sm"
        label={t("common.actions.close")}
        onClick={onDismiss}
        className="shrink-0"
      />
    </div>
  );
}
