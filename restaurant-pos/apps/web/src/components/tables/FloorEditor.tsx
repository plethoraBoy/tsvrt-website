"use client";

import { useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/common/PageStates";
import {
  CELL_HEIGHT_PX,
  GRID_COLUMNS,
  GRID_ROWS,
  applyMove,
  movePosition,
  resolveDropPosition,
  sortByPosition,
  type Direction,
  type GridPoint,
  type PositionedItem,
} from "@/lib/tables/layout";
import { groupForTable, isMergedGuest, ordersForTable } from "@/lib/tables/merge";
import type { DiningTable, Floor, MergeGroup, OrderSummary, TableStatus } from "@/lib/tables/types";

const TABLE_STATUSES: readonly TableStatus[] = ["AVAILABLE", "OCCUPIED", "RESERVED", "CLEANING", "MERGED"];

function isTableStatus(value: string): value is TableStatus {
  return (TABLE_STATUSES as readonly string[]).includes(value);
}

const tableRail: Record<TableStatus, string> = {
  AVAILABLE: "bg-success",
  OCCUPIED: "bg-accent",
  RESERVED: "bg-info",
  CLEANING: "bg-warning",
  MERGED: "bg-primary",
};

function tableRailFor(status: TableStatus): string {
  return tableRail[status] ?? "bg-line";
}

function directionForKey(key: string): Direction | undefined {
  if (key === "ArrowUp") return "up";
  if (key === "ArrowDown") return "down";
  if (key === "ArrowLeft") return "left";
  if (key === "ArrowRight") return "right";
  return undefined;
}

function samePosition(left: GridPoint, right: GridPoint): boolean {
  return left.posX === right.posX && left.posY === right.posY;
}

interface DragState {
  id: string;
  startX: number;
  startY: number;
  origin: GridPoint;
  latest: GridPoint;
  moved: boolean;
}

interface PreviewState {
  id: string;
  position: GridPoint;
}

export interface FloorEditorProps {
  floor: Floor | undefined;
  groups: readonly MergeGroup[];
  orders: readonly OrderSummary[];
  selectedIds: readonly string[];
  busy: boolean;
  onToggleSelect: (tableId: string, additive: boolean) => void;
  onMove: (tableId: string, point: GridPoint) => void;
  onStatusChange: (tableId: string, status: TableStatus) => void;
}

export function FloorEditor({
  floor,
  groups,
  orders,
  selectedIds,
  busy,
  onToggleSelect,
  onMove,
  onStatusChange,
}: FloorEditorProps) {
  const t = useTranslations();
  const gridRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const tables = useMemo(() => floor?.tables ?? [], [floor]);
  const positionedItems = useMemo<PositionedItem[]>(
    () => tables.map((table) => {
      const position = preview?.id === table.id
        ? preview.position
        : { posX: table.posX, posY: table.posY };
      return { id: table.id, ...position };
    }),
    [preview, tables]
  );
  const tablesById = useMemo(
    () => new Map(tables.map((table) => [table.id, table])),
    [tables]
  );
  const sortedTables = useMemo(
    () => sortByPosition(positionedItems.flatMap((item) => {
      const table = tablesById.get(item.id);
      return table ? [{ ...table, posX: item.posX, posY: item.posY }] : [];
    })),
    [positionedItems, tablesById]
  );

  const positionOf = (table: DiningTable): GridPoint => (
    preview?.id === table.id
      ? preview.position
      : { posX: table.posX, posY: table.posY }
  );

  const commitMove = (table: DiningTable, target: GridPoint) => {
    const current = positionOf(table);
    const nextItems = applyMove(positionedItems, table.id, target);
    const moved = nextItems.find((item) => item.id === table.id);
    if (!moved) {
      setAnnouncement(t("tables.editor.blocked"));
      return;
    }
    const nextPosition = { posX: moved.posX, posY: moved.posY };
    setPreview(null);
    if (samePosition(current, nextPosition)) {
      setAnnouncement(t("tables.editor.blocked"));
      return;
    }
    setAnnouncement(t("tables.editor.moved", {
      number: table.number,
      x: nextPosition.posX + 1,
      y: nextPosition.posY + 1,
    }));
    onMove(table.id, nextPosition);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>, table: DiningTable) => {
    if (busy || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const origin = positionOf(table);
    dragRef.current = {
      id: table.id,
      startX: event.clientX,
      startY: event.clientY,
      origin,
      latest: origin,
      moved: false,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>, table: DiningTable) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== table.id) return;
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return;

    const target = resolveDropPosition(
      drag.origin,
      { x: event.clientX - drag.startX, y: event.clientY - drag.startY },
      rect.width / GRID_COLUMNS,
      CELL_HEIGHT_PX
    );
    const nextItems = applyMove(positionedItems, table.id, target);
    const moved = nextItems.find((item) => item.id === table.id);
    if (!moved) return;
    const nextPosition = { posX: moved.posX, posY: moved.posY };
    if (samePosition(nextPosition, drag.origin) && !drag.moved) return;

    drag.moved = true;
    drag.latest = nextPosition;
    setPreview({ id: table.id, position: nextPosition });
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>, table: DiningTable) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setPreview(null);
    if (!drag || drag.id !== table.id) return;

    if (!drag.moved) {
      onToggleSelect(table.id, event.shiftKey || event.ctrlKey || event.metaKey);
      return;
    }
    if (!samePosition(drag.latest, drag.origin)) {
      onMove(table.id, drag.latest);
      setAnnouncement(t("tables.editor.moved", {
        number: table.number,
        x: drag.latest.posX + 1,
        y: drag.latest.posY + 1,
      }));
    }
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>, table: DiningTable) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onToggleSelect(table.id, event.shiftKey || event.ctrlKey || event.metaKey);
      return;
    }
    const direction = directionForKey(event.key);
    if (!direction || busy) return;
    event.preventDefault();
    commitMove(table, movePosition(positionOf(table), direction));
  };

  if (!floor) {
    return <EmptyState label={t("common.states.empty")} />;
  }

  return (
    <div className="card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <h2 className="text-base font-semibold">{floor.name}</h2>
        <p className="text-xs text-muted">{t("tables.editor.instructions")}</p>
      </div>

      <div
        ref={gridRef}
        role="grid"
        aria-label={t("tables.editor.gridLabel")}
        className="grid gap-2 rounded-xl border border-line bg-surface/40 p-2"
        style={{
          gridTemplateColumns: `repeat(${GRID_COLUMNS}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${GRID_ROWS}, ${CELL_HEIGHT_PX}px)`,
        }}
      >
        {sortedTables.map((table) => {
          const position = positionOf(table);
          const guest = isMergedGuest(groups, table.id);
          const group = groupForTable(groups, table.id);
          const primaryNumber = group
            ? tables.find((candidate) => candidate.id === group.primaryTableId)?.number ?? ""
            : "";
          const tableOrders = ordersForTable(orders, groups, table.id);
          const selected = selectedIds.includes(table.id);
          const displayStatus: TableStatus = guest ? "MERGED" : table.status;

          return (
            <div
              key={table.id}
              role="gridcell"
              tabIndex={0}
              aria-selected={selected}
              aria-label={`${t("tables.table", { number: table.number })}, ${t(`tables.status.${displayStatus}`)}, ${t("tables.orders.count", { count: tableOrders.length })}`}
              className={`relative flex flex-col justify-between overflow-hidden rounded-lg border border-line bg-card p-1.5 text-left transition hover:border-primary/50 motion-reduce:transition-none ${selected ? "ring-2 ring-primary" : ""} ${guest ? "opacity-70" : ""}`}
              style={{
                gridColumnStart: position.posX + 1,
                gridRowStart: position.posY + 1,
                touchAction: "none",
              }}
              onPointerDown={(event) => handlePointerDown(event, table)}
              onPointerMove={(event) => handlePointerMove(event, table)}
              onPointerUp={(event) => handlePointerUp(event, table)}
              onPointerCancel={() => {
                dragRef.current = null;
                setPreview(null);
              }}
              onKeyDown={(event) => handleKeyDown(event, table)}
            >
              <span className={`absolute inset-y-0 left-0 w-1 ${tableRailFor(displayStatus)}`} aria-hidden="true" />
              <div className="pl-1">
                <div className="text-xs font-bold tabular-nums">{t("tables.table", { number: table.number })}</div>
                <div className="text-[10px] text-muted tabular-nums">{t("tables.capacity", { count: table.capacity })}</div>
                {group ? (
                  <div className="truncate text-[10px] text-primary">{t("tables.merge.mergedInto", { number: primaryNumber })}</div>
                ) : null}
              </div>
              {tableOrders.length > 1 ? (
                <span className="ml-1 w-fit rounded-md border border-warning/30 bg-warning/10 px-1 text-[10px] font-semibold text-warning tabular-nums">
                  {t("tables.orders.count", { count: tableOrders.length })}
                </span>
              ) : null}
              <select
                className="control-input w-full text-[10px]"
                value={displayStatus}
                disabled={busy || guest}
                aria-label={t("common.labels.status")}
                onPointerDown={(event) => event.stopPropagation()}
                onChange={(event) => {
                  const value = event.target.value;
                  if (isTableStatus(value)) onStatusChange(table.id, value);
                }}
              >
                {TABLE_STATUSES.map((status) => (
                  <option key={status} value={status} disabled={status === "MERGED"}>
                    {t(`tables.status.${status}`)}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>

      <div aria-live="polite" className="sr-only">{announcement}</div>
    </div>
  );
}

export default FloorEditor;
