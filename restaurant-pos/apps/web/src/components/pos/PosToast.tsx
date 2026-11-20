"use client";

import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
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
        "animate-fade-in fixed bottom-5 right-5 z-[60] flex max-w-[min(30rem,calc(100vw-2.5rem))] items-center gap-3 rounded-2xl border-l-4 bg-charcoal px-4 py-3 text-ivory shadow-lift",
        toneStyles[message.tone],
      )}
      role="status"
      aria-live="polite"
    >
      <Icon size={18} aria-hidden />
      <span className="min-w-0 flex-1 text-sm font-semibold">{message.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t("common.actions.close")}
        className="rounded-lg p-1.5 text-ivory/70 transition hover:bg-ivory/10 hover:text-ivory focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ivory/20"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}
