import { BadRequestException } from "@nestjs/common";
import { D, str, type Numeric } from "../common/money";

export interface WasteInput {
  branchId: string;
  ingredientId: string;
  batchId: string | null;
  quantity: string;
  reason: string | null;
}

export interface WasteQuery {
  branchId?: string;
  from?: Date;
  to?: Date;
  take: number;
}

function requiredString(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  if (typeof value !== "string" || !value.trim()) {
    throw new BadRequestException(`${key} must be a non-empty string`);
  }
  return value.trim();
}

function positiveDecimal(value: unknown, label: string): string {
  if (typeof value !== "string" && typeof value !== "number") {
    throw new BadRequestException(`${label} must be a number`);
  }
  let quantity;
  try {
    quantity = D(value);
  } catch {
    throw new BadRequestException(`${label} must be a number`);
  }
  if (!quantity.isFinite() || quantity.lte(0)) {
    throw new BadRequestException(`${label} must be greater than zero`);
  }
  return quantity.toString();
}

export function parseWasteBody(body: Record<string, unknown>): WasteInput {
  const batchId = body.batchId;
  if (batchId !== undefined && batchId !== null && typeof batchId !== "string") {
    throw new BadRequestException("batchId must be a string");
  }
  const reason = body.reason;
  if (reason !== undefined && reason !== null && typeof reason !== "string") {
    throw new BadRequestException("reason must be a string");
  }
  return {
    branchId: requiredString(body, "branchId"),
    ingredientId: requiredString(body, "ingredientId"),
    batchId: typeof batchId === "string" && batchId.trim() ? batchId.trim() : null,
    quantity: positiveDecimal(body.quantity, "quantity"),
    reason: typeof reason === "string" && reason.trim() ? reason.trim() : null,
  };
}

function dateBound(value: string | undefined, endOfDay: boolean): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new BadRequestException("Invalid date filter");
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) date.setHours(23, 59, 59, 999);
  return date;
}

export function parseWasteQuery(query: Record<string, unknown>): WasteQuery {
  const branchId = typeof query.branchId === "string" && query.branchId.trim() ? query.branchId.trim() : undefined;
  const from = dateBound(typeof query.from === "string" ? query.from : undefined, false);
  const to = dateBound(typeof query.to === "string" ? query.to : undefined, true);
  if (from && to && from.getTime() > to.getTime()) {
    throw new BadRequestException("from must be before to");
  }
  const takeRaw = typeof query.take === "string" ? Number(query.take) : 100;
  const take = Number.isInteger(takeRaw) && takeRaw > 0 ? Math.min(takeRaw, 500) : 100;
  return { branchId, from, to, take };
}

/** Batch cost wins over the ingredient catalogue cost when a lot is known. */
export function wasteUnitCost(batchUnitCost: Numeric | null | undefined, ingredientCost: Numeric): string {
  return D(batchUnitCost ?? ingredientCost).toString();
}

export function wastageCost(quantity: Numeric, unitCost: Numeric): string {
  return str(D(quantity).times(D(unitCost)));
}
