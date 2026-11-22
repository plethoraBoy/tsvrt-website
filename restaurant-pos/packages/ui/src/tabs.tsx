"use client";

import * as React from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { cn } from "./cn";

type Orientation = "horizontal" | "vertical";
type Variant = "primary" | "secondary";
type Align = "start" | "center" | "end";

interface TabsContextValue {
  value: string;
  setValue: (value: string) => void;
  orientation: Orientation;
  variant: Variant;
  align: Align;
  baseId: string;
  // Only triggers whose panel is actually rendered may advertise aria-controls.
  panelValues: readonly string[];
  registerPanel: (value: string) => () => void;
}

const TabsContext = React.createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const context = React.useContext(TabsContext);
  if (!context) {
    throw new Error("Tabs components must be rendered inside <Tabs>");
  }
  return context;
}

export interface TabsProps {
  children: React.ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: Orientation;
  variant?: Variant;
  align?: Align;
  className?: string;
}

export function Tabs({
  children,
  value: controlledValue,
  defaultValue = "",
  onValueChange,
  orientation = "horizontal",
  variant = "primary",
  align = "center",
  className,
}: TabsProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const [panelValues, setPanelValues] = React.useState<readonly string[]>([]);
  const baseId = React.useId();
  const value = controlledValue ?? uncontrolledValue;

  const setValue = React.useCallback(
    (next: string) => {
      if (controlledValue === undefined) setUncontrolledValue(next);
      onValueChange?.(next);
    },
    [controlledValue, onValueChange],
  );

  const registerPanel = React.useCallback((panelValue: string) => {
    setPanelValues((current) => (current.includes(panelValue) ? current : [...current, panelValue]));
    return () => setPanelValues((current) => current.filter((entry) => entry !== panelValue));
  }, []);

  const context = React.useMemo<TabsContextValue>(
    () => ({ value, setValue, orientation, variant, align, baseId, panelValues, registerPanel }),
    [value, setValue, orientation, variant, align, baseId, panelValues, registerPanel],
  );

  return (
    <TabsContext.Provider value={context}>
      <div
        data-orientation={orientation}
        data-variant={variant}
        data-align={align}
        className={cn(
          "tabs",
          variant === "primary" && "tabs--primary",
          variant === "secondary" && "tabs--secondary",
          className,
        )}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
}

export interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  scrollPreviousLabel?: string;
  scrollNextLabel?: string;
}

export function TabsList({
  label,
  scrollPreviousLabel = "Scroll to previous tab",
  scrollNextLabel = "Scroll to next tab",
  className,
  children,
  ...props
}: TabsListProps) {
  const context = useTabsContext();
  const scrollerRef = React.useRef<HTMLDivElement | null>(null);
  const [canScrollPrev, setCanScrollPrev] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(false);

  const updateOverflow = React.useCallback(() => {
    const element = scrollerRef.current;
    if (!element) return;
    if (context.orientation === "horizontal") {
      setCanScrollPrev(element.scrollLeft > 2);
      setCanScrollNext(element.scrollLeft + element.clientWidth < element.scrollWidth - 2);
    } else {
      setCanScrollPrev(element.scrollTop > 2);
      setCanScrollNext(element.scrollTop + element.clientHeight < element.scrollHeight - 2);
    }
  }, [context.orientation]);

  React.useLayoutEffect(() => {
    updateOverflow();
    const element = scrollerRef.current;
    if (!element) return;
    const observer = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(updateOverflow);
    observer?.observe(element);
    element.addEventListener("scroll", updateOverflow, { passive: true });
    window.addEventListener("resize", updateOverflow);
    return () => {
      observer?.disconnect();
      element.removeEventListener("scroll", updateOverflow);
      window.removeEventListener("resize", updateOverflow);
    };
  }, [updateOverflow, children]);

  React.useEffect(() => {
    if (context.value) return;
    const first = scrollerRef.current?.querySelector<HTMLElement>(
      '[role="tab"]:not([aria-disabled="true"])',
    );
    const firstValue = first?.dataset.value;
    if (firstValue) context.setValue(firstValue);
  }, [context]);

  const scrollByPage = (direction: -1 | 1) => {
    const element = scrollerRef.current;
    if (!element) return;
    const amount = context.orientation === "horizontal"
      ? element.clientWidth * 0.8 * direction
      : element.clientHeight * 0.8 * direction;
    if (context.orientation === "horizontal") element.scrollBy({ left: amount, behavior: "smooth" });
    else element.scrollBy({ top: amount, behavior: "smooth" });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const tabs = Array.from(
      scrollerRef.current?.querySelectorAll<HTMLElement>(
        '[role="tab"]:not([aria-disabled="true"])',
      ) ?? [],
    );
    if (tabs.length === 0) return;
    const activeIndex = tabs.indexOf(document.activeElement as HTMLElement);
    const nextKey = context.orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
    const previousKey = context.orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";

    let nextIndex: number | undefined;
    if (event.key === nextKey) nextIndex = activeIndex + 1;
    else if (event.key === previousKey) nextIndex = activeIndex - 1;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    const target = tabs[(nextIndex + tabs.length) % tabs.length];
    const targetValue = target?.dataset.value;
    if (!target || !targetValue) return;
    context.setValue(targetValue);
    target.focus();
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const PreviousIcon = context.orientation === "horizontal" ? ChevronLeft : ChevronUp;
  const NextIcon = context.orientation === "horizontal" ? ChevronRight : ChevronDown;

  return (
    <div className={cn("tabs__list-container", className)} {...props}>
      {canScrollPrev ? (
        <button
          type="button"
          className="tabs__scroll-button"
          aria-label={scrollPreviousLabel}
          onClick={() => scrollByPage(-1)}
        >
          <PreviousIcon size={16} aria-hidden />
        </button>
      ) : null}
      <div
        ref={scrollerRef}
        role="tablist"
        aria-label={label}
        aria-orientation={context.orientation}
        className="tabs__scroller"
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
      {canScrollNext ? (
        <button
          type="button"
          className="tabs__scroll-button"
          aria-label={scrollNextLabel}
          onClick={() => scrollByPage(1)}
        >
          <NextIcon size={16} aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
TabsList.displayName = "TabsList";

export interface TabsTriggerProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "value"> {
  value: string;
  icon?: React.ReactNode;
}

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ value, icon, className, children, disabled, onClick, ...props }, ref) => {
    const context = useTabsContext();
    const selected = context.value === value;

    return (
      <button
        ref={ref}
        type="button"
        role="tab"
        id={`${context.baseId}-tab-${value}`}
        data-value={value}
        data-selected={selected || undefined}
        aria-selected={selected}
        aria-controls={
          context.panelValues.includes(value)
            ? `${context.baseId}-panel-${value}`
            : undefined
        }
        aria-disabled={disabled || undefined}
        tabIndex={selected ? 0 : -1}
        className={cn("tabs__tab", className)}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || disabled) return;
          context.setValue(value);
        }}
        {...props}
      >
        {icon ? <span className="shrink-0" aria-hidden>{icon}</span> : null}
        {children}
      </button>
    );
  },
);
TabsTrigger.displayName = "TabsTrigger";

export interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  forceMount?: boolean;
}

function MountedTabsPanel({ value, selected, className, children, ...props }: TabsContentProps & { selected: boolean }) {
  const context = useTabsContext();
  React.useEffect(() => context.registerPanel(value), [context.registerPanel, value]);

  return (
    <div
      role="tabpanel"
      id={`${context.baseId}-panel-${value}`}
      aria-labelledby={`${context.baseId}-tab-${value}`}
      data-state={selected ? "active" : "inactive"}
      hidden={!selected}
      tabIndex={0}
      className={cn("tabs__panel", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function TabsContent({ value, forceMount = false, className, children, ...props }: TabsContentProps) {
  const context = useTabsContext();
  const selected = context.value === value;
  if (!selected && !forceMount) return null;

  return (
    <MountedTabsPanel
      value={value}
      selected={selected}
      className={className}
      {...props}
    >
      {children}
    </MountedTabsPanel>
  );
}
TabsContent.displayName = "TabsContent";
