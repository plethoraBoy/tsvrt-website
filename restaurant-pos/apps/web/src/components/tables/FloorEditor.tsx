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
import { TABLE_STATUSES, type DiningTable, type Floor, type MergeGroup, type OrderSummary, type TableStatus } from "@/lib/tables/types";

function isTableStatus(value: string): value is TableStatus {
  return (TABLE_STATUSES as readonly string[]).includes(value);
}

const tableRail: Record<TableStatus, string> = {
  AVAILABLE: "bg-success",
  OCCUPIED: "bg-info",
  RESERVED: "bg-warning",
  CLEANING: "bg-danger",
  MERGED: "bg-primary",
};

const legendBadge: Record<TableStatus, string> = {
  AVAILABLE: "status-badge status-success",
  OCCUPIED: "status-badge status-info",
  RESERVED: "status-badge status-warning",
  CLEANING: "status-badge status-danger",
  MERGED: "status-badge",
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

  const cellSize = () => {
    const grid = gridRef.current;
    if (!grid) return { width: CELL_HEIGHT_PX, height: CELL_HEIGHT_PX };
    const rect = grid.getBoundingClientRect();
    const style = window.getComputedStyle(grid);
    const paddingX = (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0);
    const paddingY = (Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.paddingBottom) || 0);
    const gapX = Number.parseFloat(style.columnGap) || 0;
    const gapY = Number.parseFloat(style.rowGap) || 0;
    const width = (rect.width - paddingX - gapX * (GRID_COLUMNS - 1)) / GRID_COLUMNS;
    const height = (rect.height - paddingY - gapY * (GRID_ROWS - 1)) / GRID_ROWS;
    return {
      width: width > 0 ? width : CELL_HEIGHT_PX,
      height: height > 0 ? height : CELL_HEIGHT_PX,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>, table: DiningTable) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== table.id) return;
    const { width, height } = cellSize();

    const target = resolveDropPosition(
      drag.origin,
      { x: event.clientX - drag.startX, y: event.clientY - drag.startY },
      width,
      height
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
    // The status select lives inside the cell; its arrow keys must not move the table.
    if (event.target instanceof HTMLElement && event.target.closest("select, input, button, textarea")) return;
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
    <div className="panel">
      <div className="panel-header">
        <h2 className="section-title min-w-0 truncate">{floor.name}</h2>
        <p className="hidden min-w-0 text-right text-xs text-muted sm:block">{t("tables.editor.instructions")}</p>
      </div>
      <div className="panel-body space-y-3">
        <div className="toolbar" aria-label={t("common.labels.status")}>
          {TABLE_STATUSES.map((status) => (
            <span key={status} className={legendBadge[status]}>
              {t(`tables.status.${status}`)}
            </span>
          ))}
        </div>

        <div
          ref={gridRef}
          role="grid"
          aria-label={t("tables.editor.gridLabel")}
          className="grid gap-2 rounded-[var(--radius-md)] border border-line bg-surface p-2"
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
                className={`relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[var(--radius-md)] border border-line bg-card p-1.5 text-left ${selected ? "ring-2 ring-primary" : ""} ${guest ? "opacity-70" : ""}`}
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
                <div className="min-w-0 pl-1.5">
                  <div className="truncate text-xs font-semibold tabular-nums">{t("tables.table", { number: table.number })}</div>
                  <div className="truncate text-micro text-muted tabular-nums">{t("tables.capacity", { count: table.capacity })}</div>
                  {group ? (
                    <div className="truncate text-micro text-primary">{t("tables.merge.mergedInto", { number: primaryNumber })}</div>
                  ) : null}
                </div>
                {tableOrders.length > 1 ? (
                  <span className="ml-1.5 w-fit rounded-[var(--radius-sm)] border border-line bg-surface px-1 text-micro font-semibold text-muted tabular-nums">
                    {t("tables.orders.count", { count: tableOrders.length })}
                  </span>
                ) : null}
                <select
                  className="control-input mt-auto w-full min-w-0 px-1 text-micro"
                  style={{ height: "calc(var(--theme-control-height) - 0.5rem)" }}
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
    </div>
  );
}

export default FloorEditor;
