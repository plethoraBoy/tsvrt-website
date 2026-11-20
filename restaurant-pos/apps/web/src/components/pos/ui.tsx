"use client";

import { CheckCircle2, Info, Minus, Plus, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/cn";

export type ToastTone = "success" | "error" | "info";

export interface ToastMessage {
  id: number;
  tone: ToastTone;
  text: string;
}

const toneStyles: Record<ToastTone, string> = {
  success: "border-l-success",
  error: "border-l-danger",
  info: "border-l-info",
};

export function Toast({
  message,
  onDismiss,
}: {
  message: ToastMessage | null;
  onDismiss: () => void;
}) {
  if (!message) return null;
  const Icon =
    message.tone === "success" ? CheckCircle2 : message.tone === "error" ? TriangleAlert : Info;

  return (
    <div
      className={cn(
        "animate-fade-in fixed bottom-5 right-5 z-[60] flex max-w-[min(28rem,calc(100vw-2.5rem))] items-center gap-3 rounded-2xl border-l-4 bg-charcoal px-4 py-3 text-ivory shadow-lift",
        toneStyles[message.tone],
      )}
      role="status"
      aria-live="polite"
    >
      <Icon size={18} aria-hidden />
      <span className="min-w-0 flex-1 text-sm font-medium">{message.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="rounded-md p-1 text-ivory/60 transition hover:bg-ivory/10 hover:text-ivory"
      >
        <X size={15} aria-hidden />
      </button>
    </div>
  );
}

export function Stepper({
  value,
  onChange,
  min = 1,
  compact = false,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  compact?: boolean;
}) {
  const buttonClass = cn(
    "grid place-items-center rounded-lg text-primary transition hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-30",
    compact ? "size-7" : "size-9",
  );

  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1">
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label="Decrease quantity"
      >
        <Minus size={compact ? 13 : 16} aria-hidden />
      </button>
      <span className={cn("min-w-6 text-center font-bold tabular-nums", compact && "text-xs")}>{value}</span>
      <button type="button" className={buttonClass} onClick={() => onChange(value + 1)} aria-label="Increase quantity">
        <Plus size={compact ? 13 : 16} aria-hidden />
      </button>
    </div>
  );
}

export function ItemCount({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute right-3 top-3 z-10 grid min-w-7 place-items-center rounded-full border-2 border-ivory bg-success px-1.5 py-0.5 text-xs font-extrabold tabular-nums text-white shadow-card">
      {count}
    </span>
  );
}
