"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { EMPTY_QUEUE_SNAPSHOT, getWebSyncEngine, type SyncEngine } from "@/lib/offlineQueue";
import type { QueueStatus } from "@/lib/offlineQueue";

export interface SyncStatusProps {
  engine?: SyncEngine;
  pollMs?: number;
  className?: string;
}

const STATUS_ORDER: readonly QueueStatus[] = [
  "pending",
  "syncing",
  "synced",
  "conflict",
  "failed",
];

export default function SyncStatus({ engine: engineProp, pollMs = 15_000, className }: SyncStatusProps) {
  const t = useTranslations("syncStatus");
  const locale = useLocale();
  const engine = useMemo(() => engineProp ?? getWebSyncEngine(), [engineProp]);
  const [actionError, setActionError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const subscribe = useCallback((listener: () => void) => engine.subscribe(listener), [engine]);
  const getSnapshot = useCallback(() => engine.getSnapshot(), [engine]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_QUEUE_SNAPSHOT);

  useEffect(() => engine.start({ intervalMs: pollMs }), [engine, pollMs]);

  const conflicts = useMemo(
    () => engine.getEntries().filter((entry) => entry.status === "conflict"),
    // The snapshot changes whenever a queue entry changes status.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [engine, snapshot],
  );

  const formatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }),
    [locale],
  );

  const runAction = async (task: () => Promise<unknown>, failureKey: string): Promise<void> => {
    setBusy(true);
    setActionError(undefined);
    try {
      await task();
    } catch (error) {
      console.error("Offline sync action failed", error);
      setActionError(t(failureKey));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={`card space-y-4 p-5 ${className ?? ""}`} data-status={snapshot.status} aria-live="polite">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-3">
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-xl ${
              snapshot.status === "conflict" || snapshot.status === "failed"
                ? "bg-danger/10 text-danger"
                : "bg-surface text-primary"
            }`}
            aria-hidden
          >
            {snapshot.status === "conflict" || snapshot.status === "failed" ? (
              <AlertTriangle size={18} />
            ) : (
              <RefreshCw size={18} className={snapshot.status === "syncing" ? "animate-spin motion-reduce:animate-none" : undefined} />
            )}
          </span>
          <div className="space-y-0.5">
            <h2 className="section-title mb-0">{t("title")}</h2>
            <p className="text-sm text-muted">
              {t(`status.${snapshot.status}`)} ·{" "}
              {snapshot.online ? t("online") : t("offline")}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn-secondary px-3 py-2 text-xs"
          disabled={busy}
          onClick={() =>
            void runAction(async () => {
              const report = await engine.sync({ force: true });
              if (report.failed > 0) setActionError(t("errors.syncFailed"));
            }, "errors.actionFailed")
          }
        >
          <RefreshCw size={15} aria-hidden /> {t("actions.retry")}
        </button>
      </header>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {STATUS_ORDER.map((status) => (
          <li key={status} data-status={status} className="rounded-xl border border-line bg-surface px-3 py-2">
            <span className="block text-xs text-muted">{t(`counts.${status}`)}</span>
            <strong className="mt-0.5 block text-base font-bold tabular-nums text-foreground">{snapshot[status]}</strong>
          </li>
        ))}
      </ul>

      {snapshot.total === 0 ? <p className="text-sm text-muted">{t("empty")}</p> : null}

      {snapshot.nextRetryAt !== undefined ? (
        <p className="text-sm text-muted tabular-nums">{t("nextRetryAt", { value: formatter.format(snapshot.nextRetryAt) })}</p>
      ) : null}
      {snapshot.lastSyncedAt !== undefined ? (
        <p className="text-sm text-muted tabular-nums">{t("lastSyncedAt", { value: formatter.format(snapshot.lastSyncedAt) })}</p>
      ) : null}
      {snapshot.lastError !== undefined ? (
        <p className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs font-medium text-danger" role="status">
          {t("lastError", { value: snapshot.lastError })}
        </p>
      ) : null}
      {snapshot.storageError !== undefined ? (
        <p className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs font-medium text-danger" role="status">
          {t("storageError", { value: snapshot.storageError })}
        </p>
      ) : null}
      {actionError !== undefined ? (
        <p className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs font-medium text-danger" role="alert">
          {actionError}
        </p>
      ) : null}

      {conflicts.length > 0 ? (
        <div className="space-y-2 rounded-xl border border-warning/30 bg-warning/5 p-3">
          <h3 className="section-title mb-0 text-sm">{t("conflicts.title")}</h3>
          {conflicts.map((entry) => (
            <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-card p-2 text-xs">
              <span className="text-muted tabular-nums">{entry.idempotencyKey}</span>
              <span className="tabular-nums">
                {t("conflicts.versions", {
                  local: entry.conflict?.localVersion ?? entry.version,
                  remote: entry.conflict?.remoteVersion ?? entry.version,
                })}
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-secondary px-3 py-1.5 text-xs"
                  disabled={busy}
                  onClick={() =>
                    void runAction(
                      () => engine.resolveConflict(entry.id, "SERVER_WINS"),
                      "errors.actionFailed",
                    )
                  }
                >
                  {t("actions.useServer")}
                </button>
                <button
                  type="button"
                  className="btn-secondary px-3 py-1.5 text-xs"
                  disabled={busy}
                  onClick={() =>
                    void runAction(
                      async () => {
                        const result = await engine.resolveConflict(entry.id, "LOCAL_WINS");
                        if (result.status === "pending") await engine.sync({ id: entry.id });
                      },
                      "errors.actionFailed",
                    )
                  }
                >
                  {t("actions.useLocal")}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
