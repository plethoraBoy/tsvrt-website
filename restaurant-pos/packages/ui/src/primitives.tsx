import * as React from "react";
import { AlertCircle, Inbox } from "lucide-react";
import { cn } from "./cn";

export const Badge = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement> & { tone?: "neutral" | "success" | "warning" | "danger" | "info" }>(
  ({ className, tone = "neutral", ...props }, ref) => {
    const tones: Record<string, string> = {
      neutral: "bg-[var(--muted)] text-[var(--muted-foreground)]",
      success: "bg-[color-mix(in_oklab,var(--success)_16%,transparent)] text-[var(--success)]",
      warning: "bg-[color-mix(in_oklab,var(--warning)_16%,transparent)] text-[var(--warning)]",
      danger: "bg-[color-mix(in_oklab,var(--destructive)_16%,transparent)] text-[var(--destructive)]",
      info: "bg-[color-mix(in_oklab,var(--info)_16%,transparent)] text-[var(--info)]"
    };
    return <span ref={ref} className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", tones[tone], className)} {...props} />;
  }
);
Badge.displayName = "Badge";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full rounded-[var(--radius-md)] border border-[var(--input)] bg-[var(--card)] px-3 text-sm text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted-foreground)] focus:ring-2 focus:ring-[var(--ring)] disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-[var(--border)] p-10 text-center">
      <Inbox className="h-6 w-6 text-[var(--muted-foreground)]" aria-hidden />
      <p className="font-medium">{title}</p>
      {description ? <p className="max-w-sm text-sm text-[var(--muted-foreground)]">{description}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-[var(--destructive)] bg-[color-mix(in_oklab,var(--destructive)_8%,transparent)] p-10 text-center">
      <AlertCircle className="h-6 w-6 text-[var(--destructive)]" aria-hidden />
      <p className="font-medium">{title}</p>
      {description ? <p className="max-w-sm text-sm text-[var(--muted-foreground)]">{description}</p> : null}
      {action}
    </div>
  );
}
