import { cn } from "@/lib/cn";

export const dialogActionsClass = "flex gap-2";

interface DialogActionsProps {
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  disabled?: boolean;
  confirmTone?: "primary" | "danger";
  className?: string;
}

export function DialogActions({
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
  disabled = false,
  confirmTone = "primary",
  className,
}: DialogActionsProps) {
  return (
    <div className={cn(dialogActionsClass, className)}>
      <button type="button" onClick={onCancel} className="btn-secondary flex-1">
        {cancelLabel}
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={disabled}
        className={confirmTone === "danger" ? "btn-danger flex-1" : "btn-primary flex-1"}
      >
        {confirmLabel}
      </button>
    </div>
  );
}
