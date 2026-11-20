import { AlertCircle, Inbox, LoaderCircle } from "lucide-react";
import { SkeletonCard } from "@restaurant-pos/ui";

interface PageStateProps {
  label: string;
  className?: string;
}

export function LoadingState({ label, className = "" }: PageStateProps) {
  return (
    <div
      role="status"
      className={`flex items-center gap-3 rounded-card border border-line bg-card px-4 py-3 text-sm text-muted shadow-card ${className}`}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-surface text-primary">
        <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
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
    <div
      role="alert"
      className={`flex items-center gap-3 rounded-card border border-danger/30 bg-danger/5 px-4 py-3 text-sm font-medium text-danger ${className}`}
    >
      <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ label, className = "" }: PageStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line bg-surface/40 px-4 py-8 text-center text-sm text-muted ${className}`}
    >
      <Inbox size={20} className="text-muted" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
