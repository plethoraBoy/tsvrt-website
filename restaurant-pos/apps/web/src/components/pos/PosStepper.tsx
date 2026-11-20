"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

export interface PosStepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  largeControls?: boolean;
}

export default function PosStepper({
  value,
  onChange,
  min = 1,
  largeControls = false,
}: PosStepperProps) {
  const t = useTranslations();

  const buttonClass = cn(
    "grid shrink-0 place-items-center rounded-xl text-primary transition hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20",
    largeControls ? "size-12" : "size-9",
  );

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-2xl border border-line bg-surface p-1",
        largeControls && "gap-2 p-1.5",
      )}
      role="group"
      aria-label={t("common.labels.quantity")}
    >
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={t("pos.stepper.decrease", { defaultValue: "Decrease quantity" })}
      >
        <Minus size={largeControls ? 20 : 16} aria-hidden />
      </button>
      <output
        className={cn(
          "min-w-8 text-center font-extrabold tabular-nums",
          largeControls ? "text-xl" : "text-sm",
        )}
        aria-live="polite"
      >
        {value}
      </output>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(value + 1)}
        aria-label={t("pos.stepper.increase", { defaultValue: "Increase quantity" })}
      >
        <Plus size={largeControls ? 20 : 16} aria-hidden />
      </button>
    </div>
  );
}
