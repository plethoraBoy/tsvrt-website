import * as React from "react";
import { AlertCircle, Inbox } from "lucide-react";
import { cn } from "./cn";

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";
export type BadgeVariant = "soft" | "solid" | "outline" | "dot";
export type BadgeSize = "sm" | "md";

const badgeTones: Record<BadgeTone, { soft: string; solid: string; outline: string; dot: string }> = {
  neutral: {
    // Neutral styling comes from --badge-* so it stays independent of other
    // tones; solid keeps its high-contrast treatment.
    soft: "",
    solid: "bg-foreground text-background",
    outline: "border",
    dot: "",
  },
  success: {
    soft: "bg-success-bg text-success",
    solid: "bg-success text-white",
    outline: "border border-success/40 text-success",
    dot: "text-success",
  },
  warning: {
    soft: "bg-warning-bg text-warning",
    solid: "bg-warning text-white",
    outline: "border border-warning/40 text-warning",
    dot: "text-warning",
  },
  danger: {
    soft: "bg-danger-bg text-danger",
    solid: "bg-danger text-white",
    outline: "border border-danger/40 text-danger",
    dot: "text-danger",
  },
  info: {
    soft: "bg-info-bg text-info",
    solid: "bg-info text-white",
    outline: "border border-info/40 text-info",
    dot: "text-info",
  },
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  variant?: BadgeVariant;
  size?: BadgeSize;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, tone = "neutral", variant = "soft", size = "md", children, ...props }, ref) => (
    <span
      ref={ref}
      data-variant={variant}
      data-tone={tone}
      data-slot="badge"
      className={cn(
        "ui-badge inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold",
        size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs",
        badgeTones[tone][variant],
        className
      )}
      {...props}
    >
      {variant === "dot" ? (
        <span className="ui-badge__dot size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
      ) : null}
      {children}
    </span>
  )
);
Badge.displayName = "Badge";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Lower emphasis for inputs placed inside a surface or card. */
  variant?: "primary" | "secondary";
  invalid?: boolean;
  /** Marks a validated field; consumes `--input-success-border`. */
  valid?: boolean;
  fullWidth?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, variant = "primary", invalid = false, valid = false, fullWidth = true, ...props }, ref) => {
    const ariaInvalid = props["aria-invalid"];
    const showValid =
      valid &&
      !invalid &&
      (ariaInvalid === undefined || ariaInvalid === false || ariaInvalid === "false");
    return (
      <input
        ref={ref}
        data-variant={variant}
        data-invalid={invalid || undefined}
        data-valid={showValid || undefined}
        aria-invalid={invalid || props["aria-invalid"] || undefined}
        className={cn(
          "ui-input h-10 rounded-[var(--radius-md)] border border-line bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10 disabled:pointer-events-none disabled:opacity-50 read-only:bg-secondary",
          variant === "secondary" && "bg-secondary",
          invalid && "border-danger bg-danger-bg text-danger focus:border-danger focus:ring-danger/10",
          showValid && "border-[var(--input-success-border)] focus:border-[var(--input-success-border)]",
          fullWidth && "w-full",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export interface EmptyStateProps {
  title?: string;
  /** Backwards-compatible alias for `title`. */
  label?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ title, label, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "ui-empty-state flex flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-line p-10 text-center",
        className
      )}
    >
      <span className="ui-empty-state__icon grid size-10 place-items-center rounded-full bg-secondary text-muted">
        <Inbox size={18} aria-hidden />
      </span>
      <p className="font-medium">{title ?? label}</p>
      {description ? <p className="max-w-sm text-sm text-muted">{description}</p> : null}
      {action}
    </div>
  );
}

export interface ErrorStateProps extends EmptyStateProps {}

export function ErrorState({ title, label, description, action, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "ui-error-state flex flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-danger/30 bg-danger-bg p-10 text-center",
        className
      )}
    >
      <span className="ui-error-state__icon grid size-10 place-items-center rounded-full bg-card text-danger">
        <AlertCircle size={18} aria-hidden />
      </span>
      <p className="font-medium text-danger">{title ?? label}</p>
      {description ? <p className="max-w-sm text-sm text-muted">{description}</p> : null}
      {action}
    </div>
  );
}
