import type { ReactNode } from "react";
import { AlertCircle, Inbox } from "lucide-react";
import { resolveApiMessage } from "@restaurant-pos/shared";
import { useTranslation } from "react-i18next";
import { useLocaleStore } from "../../store/localeStore";

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

interface PanelProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

export function Panel({ title, description, actions, className = "", bodyClassName = "p-5", children }: PanelProps) {
  return (
    <section className={`rounded-card border border-line bg-card shadow-card ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold tracking-wide text-foreground">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

interface DataStateProps {
  loading?: boolean;
  error?: unknown;
  empty?: boolean;
  loadingLabel?: string;
  errorLabel?: string;
  emptyLabel?: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function DataState({
  loading,
  error,
  empty,
  loadingLabel,
  errorLabel,
  emptyLabel,
  retryLabel,
  onRetry,
}: DataStateProps) {
  const { t } = useTranslation();
  const locale = useLocaleStore((state) => state.locale);
  const label = loadingLabel ?? t("common.states.loading");
  const errorMessage = errorLabel ?? (error ? resolveApiMessage(locale, error) : t("common.states.error"));
  const noResults = emptyLabel ?? t("common.states.empty");
  const retry = retryLabel ?? t("common.actions.retry");

  if (loading) {
    return (
      <div role="status" className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-line bg-surface/50 px-4 py-10 text-center">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-primary" aria-hidden="true" />
        <p className="text-sm text-muted">{label}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-danger/30 bg-danger/5 px-4 py-10 text-center">
        <AlertCircle size={20} className="text-danger" aria-hidden="true" />
        <p className="text-sm font-medium text-danger">{errorMessage}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-1 inline-flex items-center rounded-xl border border-line bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition hover:border-primary hover:text-primary"
          >
            {retry}
          </button>
        )}
      </div>
    );
  }

  if (empty) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-dashed border-line bg-surface/50 px-4 py-10 text-center">
        <Inbox size={20} className="text-muted" aria-hidden="true" />
        <p className="text-sm text-muted">{noResults}</p>
      </div>
    );
  }

  return null;
}
