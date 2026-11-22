import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { cn } from "./cn";

/**
 * HeroUI-inspired semantic button variants. Styles are intentionally local
 * (no HeroUI package) and use the project's centralized design tokens.
 */
export const buttonVariants = cva(
  "ui-button inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/20 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[pending=true]:pointer-events-none data-[pending=true]:opacity-70",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-contrast hover:bg-primary-hover active:bg-primary-hover",
        secondary: "bg-secondary text-foreground hover:bg-border active:bg-border",
        tertiary: "text-muted hover:bg-surface hover:text-foreground active:bg-secondary",
        outline: "border border-line bg-card text-foreground hover:bg-surface active:bg-secondary",
        ghost: "text-muted hover:bg-surface hover:text-foreground active:bg-secondary",
        danger: "bg-danger text-white hover:bg-danger/90 active:bg-danger/90",
        "danger-soft": "bg-danger-bg text-danger hover:bg-danger/15 active:bg-danger/15",
        /** Backwards-compatible alias for `danger`. */
        destructive: "bg-danger text-white hover:bg-danger/90 active:bg-danger/90",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4",
        lg: "h-11 px-5",
        icon: "size-10 p-0",
        "icon-sm": "size-8 p-0",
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

/** Groups related actions with shared edges, following HeroUI's button group pattern. */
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
