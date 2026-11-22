"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import { cn } from "./cn";
import { Button, type ButtonProps } from "./button";

/** Icon-only close/dismiss control. All visuals use the project design tokens. */
export const closeButtonVariants = cva(
  "ui-close-button inline-flex shrink-0 items-center justify-center rounded-[var(--radius-md)] text-muted outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/20 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
  {
    variants: {
      variant: {
        tertiary: "hover:bg-secondary hover:text-foreground active:bg-border",
        ghost: "hover:bg-surface hover:text-foreground active:bg-secondary",
        danger: "hover:bg-danger-bg hover:text-danger active:bg-danger/15",
      },
      size: {
        sm: "size-7",
        md: "size-8",
        lg: "size-10",
      },
    },
    defaultVariants: {
      variant: "ghost",
      size: "md",
    },
  }
);

type CloseButtonBaseProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> &
  VariantProps<typeof closeButtonVariants>;

/** An accessible name is mandatory: pass `label` or `aria-label`. */
export type CloseButtonProps = CloseButtonBaseProps &
  (
    | { label: string; "aria-label"?: string }
    | { label?: undefined; "aria-label": string }
  );

export const CloseButton = React.forwardRef<HTMLButtonElement, CloseButtonProps>(
  (
    {
      label,
      "aria-label": ariaLabel,
      variant = "ghost",
      size = "md",
      type = "button",
      disabled,
      className,
      ...props
    },
    ref
  ) => {
    const iconSize = size === "sm" ? 14 : size === "lg" ? 20 : 16;

    return (
      <button
        ref={ref}
        type={type}
        aria-label={label ?? ariaLabel}
        disabled={disabled}
        data-variant={variant ?? undefined}
        data-size={size ?? undefined}
        className={cn(closeButtonVariants({ variant, size }), className)}
        {...props}
      >
        <X size={iconSize} aria-hidden />
      </button>
    );
  }
);
CloseButton.displayName = "CloseButton";

export type ToggleButtonVariant = "solid" | "outline" | "soft" | "ghost";
export type ToggleButtonSize = "sm" | "md" | "lg";

/**
 * Adds the selected-state treatment on top of the shared `Button` variants.
 * `solid` relies on the button's own selected variant; the others override it.
 */
export const toggleButtonVariants = cva("ui-toggle-button", {
  variants: {
    variant: {
      solid: "",
      outline: "border border-line",
      soft: "",
      ghost: "",
    },
    selected: {
      true: "",
      false: "",
    },
  },
  compoundVariants: [
    {
      variant: "outline",
      selected: true,
      className:
        "border-primary bg-primary-light text-primary hover:bg-primary-light active:bg-primary-light",
    },
    {
      variant: "soft",
      selected: true,
      className: "bg-primary-light text-primary hover:bg-primary-light active:bg-primary-light",
    },
    {
      variant: "ghost",
      selected: true,
      className: "bg-primary-light text-primary hover:bg-primary-light active:bg-primary-light",
    },
  ],
  defaultVariants: {
    variant: "soft",
    selected: false,
  },
});

interface ToggleGroupContextValue {
  selectedValues: string[];
  toggle: (value: string) => void;
  size: ToggleButtonSize;
  variant: ToggleButtonVariant;
  isDisabled: boolean;
}

const ToggleGroupContext = React.createContext<ToggleGroupContextValue | null>(null);

export interface ToggleButtonProps
  extends Omit<ButtonProps, "value" | "onChange" | "variant" | "size">,
    VariantProps<typeof toggleButtonVariants> {
  /** Stable value used by a parent `ToggleButtonGroup` for selection. */
  value?: string;
  size?: ToggleButtonSize;
  icon?: React.ReactNode;
  selected?: boolean;
  defaultSelected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
}

export const ToggleButton = React.forwardRef<HTMLButtonElement, ToggleButtonProps>(
  (
    {
      value,
      icon,
      selected: selectedProp,
      defaultSelected = false,
      onSelectedChange,
      variant,
      size,
      disabled,
      className,
      children,
      onClick,
      ...props
    },
    ref
  ) => {
    const group = React.useContext(ToggleGroupContext);
    const [uncontrolledSelected, setUncontrolledSelected] = React.useState(defaultSelected);
    const groupSelected =
      group && value !== undefined ? group.selectedValues.includes(value) : undefined;
    const selected = groupSelected ?? selectedProp ?? uncontrolledSelected;
    const isDisabled = Boolean(disabled || group?.isDisabled || props["aria-disabled"]);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (event.defaultPrevented || isDisabled) return;
      if (group && value !== undefined) {
        group.toggle(value);
        return;
      }
      const next = !selected;
      if (selectedProp === undefined) setUncontrolledSelected(next);
      onSelectedChange?.(next);
    };

    const resolvedVariant = variant ?? group?.variant ?? "soft";
    const resolvedSize = size ?? group?.size ?? "md";
    const buttonVariant: ButtonProps["variant"] =
      resolvedVariant === "solid"
        ? selected
          ? "primary"
          : "secondary"
        : resolvedVariant === "outline"
          ? "outline"
          : resolvedVariant === "soft"
            ? "secondary"
            : "ghost";

    return (
      <Button
        ref={ref}
        type="button"
        variant={buttonVariant}
        size={resolvedSize}
        disabled={isDisabled}
        aria-pressed={selected}
        data-selected={selected || undefined}
        data-variant={resolvedVariant}
        className={cn(toggleButtonVariants({ variant: resolvedVariant, selected }), className)}
        onClick={handleClick}
        {...props}
      >
        {icon ? (
          <span className="shrink-0" aria-hidden>
            {icon}
          </span>
        ) : null}
        {children}
      </Button>
    );
  }
);
ToggleButton.displayName = "ToggleButton";

export interface ToggleButtonGroupProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  /** Selected values. In `single` mode only the first entry is considered. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  selectionMode?: "single" | "multiple";
  orientation?: "horizontal" | "vertical";
  isDisabled?: boolean;
  size?: ToggleButtonSize;
  variant?: ToggleButtonVariant;
}

export function ToggleButtonGroup({
  value,
  defaultValue = [],
  onValueChange,
  selectionMode = "single",
  orientation = "horizontal",
  isDisabled = false,
  size = "md",
  variant = "soft",
  className,
  children,
  ...props
}: ToggleButtonGroupProps) {
  const [uncontrolled, setUncontrolled] = React.useState<string[]>(() => defaultValue);
  const current = value ?? uncontrolled;
  const selectedValues = React.useMemo(
    () => (selectionMode === "single" ? current.slice(0, 1) : current),
    [current, selectionMode]
  );

  const toggle = React.useCallback(
    (buttonValue: string) => {
      const next = new Set(selectedValues);
      if (selectionMode === "single") {
        const wasSelected = next.has(buttonValue);
        next.clear();
        if (!wasSelected) next.add(buttonValue);
      } else if (next.has(buttonValue)) {
        next.delete(buttonValue);
      } else {
        next.add(buttonValue);
      }
      const result = Array.from(next);
      if (value === undefined) setUncontrolled(result);
      onValueChange?.(result);
    },
    [selectedValues, selectionMode, value, onValueChange]
  );

  const context = React.useMemo<ToggleGroupContextValue>(
    () => ({ selectedValues, toggle, size, variant, isDisabled }),
    [selectedValues, toggle, size, variant, isDisabled]
  );

  return (
    <ToggleGroupContext.Provider value={context}>
      <div
        role="group"
        data-orientation={orientation}
        data-selection-mode={selectionMode}
        data-disabled={isDisabled || undefined}
        className={cn(
          "ui-toggle-group inline-flex gap-1",
          orientation === "vertical" && "flex-col",
          className
        )}
        {...props}
      >
        {React.Children.map(children, (child) =>
          React.isValidElement<ToggleButtonProps>(child)
            ? React.cloneElement(child, {
                size: child.props.size ?? size,
                variant: child.props.variant ?? variant,
                disabled: child.props.disabled ?? isDisabled,
              })
            : child
        )}
      </div>
    </ToggleGroupContext.Provider>
  );
}
ToggleButtonGroup.displayName = "ToggleButtonGroup";
