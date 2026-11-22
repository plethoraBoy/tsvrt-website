import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { cn } from "./cn";

/**
 * Semantic button variants. Styles are local and use the project's centralized
 * design tokens.
 */
export const buttonVariants = cva(
  "ui-button inline-flex w-[var(--button-width)] shrink-0 items-center justify-center gap-[var(--button-icon-gap)] whitespace-nowrap rounded-[var(--button-primary-radius)] text-[length:var(--button-font-size)] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--button-primary-focus-ring)] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[pending=true]:pointer-events-none data-[pending=true]:opacity-70",
  {
    variants: {
      variant: {
        primary: "border border-[var(--button-primary-border)] bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] shadow-[var(--button-primary-shadow)] hover:bg-[var(--button-primary-hover-bg)] hover:text-[var(--button-primary-hover-text)] active:bg-[var(--button-primary-active-bg)]",
        secondary: "border border-[var(--button-primary-border)] bg-[var(--button-secondary-bg)] text-[var(--button-secondary-text)] hover:bg-[var(--button-secondary-hover-bg)] active:bg-[var(--button-secondary-hover-bg)]",
        tertiary: "text-[var(--button-secondary-text)] hover:bg-[var(--button-secondary-hover-bg)] active:bg-[var(--button-secondary-hover-bg)]",
        outline: "border border-[var(--button-primary-border)] bg-[var(--button-outline-bg)] text-[var(--button-secondary-text)] hover:bg-[var(--button-secondary-hover-bg)] active:bg-[var(--button-secondary-hover-bg)]",
        ghost: "bg-[var(--button-ghost-bg)] text-[var(--button-secondary-text)] hover:bg-[var(--button-secondary-hover-bg)] active:bg-[var(--button-secondary-hover-bg)]",
        danger: "border border-[var(--button-danger-bg)] bg-[var(--button-danger-bg)] text-[var(--button-danger-text)] hover:bg-[var(--button-danger-hover-bg)] active:bg-[var(--button-danger-hover-bg)]",
        "danger-soft": "bg-[var(--toast-error-bg)] text-[var(--toast-error-text)] hover:bg-[var(--toast-error-bg)] active:bg-[var(--toast-error-bg)]",
        /** Backwards-compatible alias for `danger`. */
        destructive: "border border-[var(--button-danger-bg)] bg-[var(--button-danger-bg)] text-[var(--button-danger-text)] hover:bg-[var(--button-danger-hover-bg)] active:bg-[var(--button-danger-hover-bg)]",
      },
      size: {
        sm: "h-[calc(var(--button-height)-0.5rem)] px-[calc(var(--button-padding-x)-0.25rem)] text-xs",
        md: "h-[var(--button-height)] px-[var(--button-padding-x)]",
        lg: "h-[calc(var(--button-height)+0.25rem)] px-[calc(var(--button-padding-x)+0.25rem)]",
        icon: "size-[var(--button-height)] p-0",
        "icon-sm": "size-[calc(var(--button-height)-0.5rem)] p-0",
      },
      fullWidth: {
        true: "w-full",
      },
      pending: {
        true: "",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Shows a spinner and blocks interaction while work is in flight. */
  isPending?: boolean;
  /** Square button for a single icon; keeps the label accessible. */
  isIconOnly?: boolean;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      fullWidth,
      asChild = false,
      isPending = false,
      isIconOnly = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const classes = cn(
      buttonVariants({
        variant,
        size: isIconOnly && !size ? "icon" : size,
        fullWidth,
        pending: isPending,
      }),
      className
    );

    if (asChild) {
      return (
        <Slot
          ref={ref}
          className={classes}
          aria-disabled={disabled || undefined}
          data-pending={isPending || undefined}
        >
          {children}
        </Slot>
      );
    }

    return (
      <button
        ref={ref}
        className={classes}
        disabled={disabled || isPending}
        aria-busy={isPending || undefined}
        aria-disabled={disabled || undefined}
        data-pending={isPending || undefined}
        data-icon-only={isIconOnly || undefined}
        {...props}
      >
        {isPending ? (
          <>
            <LoaderCircle size={16} className="animate-spin" aria-hidden />
            {isIconOnly ? null : children}
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);
Button.displayName = "Button";

export interface ButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
}

/** Groups related actions with shared edges. */
export function ButtonGroup({
  orientation = "horizontal",
  className,
  children,
  ...props
}: ButtonGroupProps) {
  return (
    <div
      role="group"
      data-orientation={orientation}
      className={cn("ui-button-group", className)}
      {...props}
    >
      {children}
    </div>
  );
}
