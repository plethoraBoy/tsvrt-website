import { Inbox } from "lucide-react";
import { Alert, SkeletonCard, Spinner } from "@restaurant-pos/ui";

interface PageStateProps {
  label: string;
  className?: string;
}

export function LoadingState({ label, className = "" }: PageStateProps) {
  return (
    <div
      role="status"
      className={`card flex items-center gap-3 px-4 py-3 text-sm text-muted ${className}`}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-[var(--radius-md)] bg-accent text-primary">
        <Spinner size={16} />
      </span>
      <span>{label}</span>
    </div>
  );
}

export function LoadingSkeleton({ label, className = "" }: PageStateProps) {
  return <SkeletonCard label={label} className={className} />;
}

export function ErrorState({ label, className = "" }: PageStateProps) {
  return (
    <Alert
      role="alert"
      tone="danger"
      title={label}
      className={`items-center border-danger px-4 py-3 ${className}`}
    />
  );
}

export function EmptyState({ label, className = "" }: PageStateProps) {
  return (
    <div
      className={`card flex flex-col items-center justify-center gap-2 border-dashed bg-surface px-4 py-10 text-center text-sm text-muted ${className}`}
    >
      <Inbox size={20} className="text-muted" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
