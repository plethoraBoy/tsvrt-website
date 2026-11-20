"use client";

import * as React from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { X } from "lucide-react";
import { cn } from "./cn";

export type ToastTone = "default" | "success" | "error" | "info";

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  duration?: number;
}

interface ToastRecord extends ToastOptions {
  id: string;
  open: boolean;
}

export interface ToastContextValue {
  /** Enqueue a toast and return its id so it can be dismissed early. */
  toast: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside a ToastProvider");
  }
  return context;
}

const toneClasses: Record<ToastTone, string> = {
  default: "border-[var(--border)] bg-[var(--card)]",
  success:
    "border-[var(--success)] bg-[color-mix(in_oklab,var(--success)_10%,var(--card))]",
  error:
    "border-[var(--destructive)] bg-[color-mix(in_oklab,var(--destructive)_10%,var(--card))]",
  info: "border-[var(--info)] bg-[color-mix(in_oklab,var(--info)_10%,var(--card))]",
};

export interface ToastProviderProps {
  children: React.ReactNode;
  /** Author-localized announcement label supplied by the consuming app. */
  label: string;
  /** Translated accessible label for the icon-only close button. */
  closeLabel: string;
  duration?: number;
}

export function ToastProvider({
  children,
  label,
  closeLabel,
  duration,
}: ToastProviderProps) {
  const [toasts, setToasts] = React.useState<ToastRecord[]>([]);
  const idBase = React.useId();
  const sequence = React.useRef(0);

  const dismiss = React.useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = React.useCallback(
    (options: ToastOptions) => {
      sequence.current += 1;
      const id = `${idBase}-toast-${sequence.current}`;
      setToasts((current) => [
        ...current,
        { ...options, id, open: true, tone: options.tone ?? "default" },
      ]);
      return id;
    },
    [idBase]
  );

  const context = React.useMemo<ToastContextValue>(
    () => ({ toast, dismiss }),
    [toast, dismiss]
  );

  return (
    <ToastPrimitive.Provider label={label} duration={duration}>
      <ToastContext.Provider value={context}>{children}</ToastContext.Provider>
      {toasts.map((item) => (
        <ToastPrimitive.Root
          key={item.id}
          open={item.open}
          duration={item.duration}
          onOpenChange={(open) => {
            if (!open) dismiss(item.id);
          }}
          className={cn(
            "flex w-full items-start gap-3 rounded-[var(--radius-lg)] border p-4 text-[var(--foreground)] shadow-[var(--shadow-md)]",
            toneClasses[item.tone ?? "default"]
          )}
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <ToastPrimitive.Title className="text-sm font-semibold">
              {item.title}
            </ToastPrimitive.Title>
            {item.description ? (
              <ToastPrimitive.Description className="text-xs text-[var(--muted-foreground)]">
                {item.description}
              </ToastPrimitive.Description>
            ) : null}
          </div>
          <ToastPrimitive.Close
            type="button"
            aria-label={closeLabel}
            className="grid size-7 shrink-0 place-items-center rounded-[var(--radius-md)] text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <X size={16} aria-hidden="true" />
          </ToastPrimitive.Close>
        </ToastPrimitive.Root>
      ))}
      <ToastPrimitive.Viewport
        label={`${label} ({hotkey})`}
        className="fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] list-none flex-col gap-2 outline-none"
      />
    </ToastPrimitive.Provider>
  );
}
