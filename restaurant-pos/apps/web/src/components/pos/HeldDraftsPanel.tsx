"use client";

import { localizedItemName } from "@restaurant-pos/pos-core";
import { ClipboardList, Play, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import type { HeldOrderDraft } from "@/lib/pos/heldDrafts";

export interface HeldDraftsPanelProps {
  drafts: HeldOrderDraft[];
  locale: string;
  largeControls?: boolean;
  onResume: (draft: HeldOrderDraft) => void;
  onRemove: (draft: HeldOrderDraft) => void;
  className?: string;
}

export default function HeldDraftsPanel({
  drafts,
  locale,
  largeControls = false,
  onResume,
  onRemove,
  className,
}: HeldDraftsPanelProps) {
  const t = useTranslations();

  const labelFor = (draft: HeldOrderDraft): string => {
    const firstLine = draft.snapshot.lines[0];
    return firstLine ? localizedItemName(firstLine, locale) : t("pos.held.title", { defaultValue: "Held orders" });
  };

  return (
    <section
      aria-label={t("pos.held.title", { defaultValue: "Held orders" })}
      className={cn(
        "min-w-0 flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-card",
        className,
      )}
    >
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-gradient-to-br from-card to-surface px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <ClipboardList size={largeControls ? 20 : 17} aria-hidden />
          </span>
          <h2 className="text-sm font-extrabold tracking-tight">{t("pos.held.title", { defaultValue: "Held orders" })}</h2>
        </div>
        <span className="grid min-w-7 place-items-center rounded-lg bg-primary px-2 py-1 text-xs font-extrabold tabular-nums text-primary-contrast shadow-card">
          {drafts.length}
        </span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto bg-background p-3">
        {drafts.length === 0 ? (
          <div className="flex min-h-20 items-center justify-center rounded-2xl border border-dashed border-line bg-card p-4 text-center text-xs font-semibold text-muted">
            {t("pos.held.empty", { defaultValue: "No held orders" })}
          </div>
        ) : (
          <ul className="space-y-2">
            {drafts.map((draft) => {
              const label = labelFor(draft);
              const count = draft.snapshot.lines.reduce((sum, line) => sum + line.quantity, 0);
              return (
                <li
                  key={draft.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-card p-3 shadow-sm"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold">{label}</div>
                    <div className="text-[11px] font-semibold text-muted">
                      {t("pos.held.items", { count, defaultValue: "{count} items" })}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      className={cn(
                        "grid place-items-center rounded-xl bg-primary text-primary-contrast shadow-card transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30",
                        largeControls ? "size-12" : "size-9",
                      )}
                      onClick={() => onResume(draft)}
                      aria-label={t("pos.held.resumeDraft", {
                        label,
                        defaultValue: "Resume {label}",
                      })}
                      title={t("pos.held.resumeDraft", {
                        label,
                        defaultValue: "Resume {label}",
                      })}
                    >
                      <Play size={largeControls ? 20 : 16} aria-hidden />
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "grid place-items-center rounded-xl border border-line bg-surface text-terracotta transition hover:border-terracotta focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-terracotta/20",
                        largeControls ? "size-12" : "size-9",
                      )}
                      onClick={() => onRemove(draft)}
                      aria-label={t("pos.held.removeDraft", {
                        label,
                        defaultValue: "Remove {label}",
                      })}
                      title={t("pos.held.removeDraft", {
                        label,
                        defaultValue: "Remove {label}",
                      })}
                    >
                      <Trash2 size={largeControls ? 20 : 16} aria-hidden />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
