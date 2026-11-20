import { z } from "zod";
import { APPEARANCE_MODES, LOCALES } from "@restaurant-pos/configuration";

const id = z.string().min(1, "validation.id.required");
const moneyMinor = z.number().int("validation.money.integer").min(0, "validation.money.negative");
const rate = z.number().min(0, "validation.rate.negative").max(100, "validation.rate.tooHigh");
const positiveQuantity = z.number().int("validation.quantity.integer").positive("validation.quantity.positive");

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("validation.email.invalid"),
  password: z.string().min(8, "validation.password.min")
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(20, "validation.refreshToken.invalid")
});

export const taxRuleSchema = z.object({
  cgstRate: rate,
  sgstRate: rate,
  igstRate: rate,
  mode: z.enum(["EXCLUSIVE", "INCLUSIVE"]),
  interState: z.boolean()
});

export const orderItemInputSchema = z.object({
  menuItemId: id,
  variantId: id.optional(),
  addonIds: z.array(id).default([]),
  quantity: positiveQuantity,
  unitPriceMinor: moneyMinor,
  addonTotalMinor: moneyMinor,
  discountMinor: moneyMinor.optional(),
  notes: z.string().max(1000, "validation.notes.tooLong").optional(),
  taxRule: taxRuleSchema
});

export const createOrderSchema = z.object({
  branchId: id,
  tableId: id.optional(),
  customerId: id.optional(),
  type: z.enum(["DINE_IN", "TAKEAWAY", "PICKUP", "DELIVERY", "COUNTER", "ONLINE"]),
  items: z.array(orderItemInputSchema).min(1, "validation.order.itemsRequired"),
  orderDiscountMinor: moneyMinor.optional(),
  serviceChargeMinor: moneyMinor.optional(),
  deliveryChargeMinor: moneyMinor.optional(),
  notes: z.string().max(1000, "validation.notes.tooLong").optional(),
  idempotencyKey: z.string().uuid("validation.idempotency.invalid")
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED", "CANCELLED"]),
  reason: z.string().max(500).optional()
});

export const recordPaymentSchema = z.object({
  orderId: id,
  method: z.enum(["CASH", "UPI", "QR", "CARD", "ONLINE", "BANK_TRANSFER"]),
  amountMinor: moneyMinor.refine((value) => value > 0, "validation.payment.amountRequired"),
  reference: z.string().max(120).optional(),
  idempotencyKey: z.string().uuid("validation.idempotency.invalid")
});

export const refundSchema = z.object({
  orderId: id,
  amountMinor: moneyMinor.refine((value) => value > 0, "validation.refund.amountRequired"),
  reason: z.string().min(3, "validation.refund.reasonRequired"),
  permission: z.literal("payments.refund")
});

export const menuItemSchema = z.object({
  categoryId: id,
  name: z.string().trim().min(1, "validation.name.required"),
  nameTa: z.string().trim().optional(),
  description: z.string().max(2000).optional(),
  priceMinor: moneyMinor,
  costMinor: moneyMinor,
  isVeg: z.boolean(),
  available: z.boolean(),
  taxRate: rate,
  station: z.enum(["MAIN", "GRILL", "BAKERY", "BEVERAGES", "DESSERTS"]),
  imageUrl: z.string().url("validation.image.invalid").optional()
});

export const tableStatusSchema = z.object({
  status: z.enum(["AVAILABLE", "OCCUPIED", "RESERVED", "CLEANING"]),
  orderId: id.optional()
});

export const stockAdjustmentSchema = z.object({
  branchId: id,
  ingredientId: id,
  type: z.enum(["RECEIPT", "WASTAGE", "ADJUSTMENT", "TRANSFER", "SALE", "REFUND_REVERSAL"]),
  quantity: z.number().refine((value) => value !== 0, "validation.stock.quantityNonZero"),
  reason: z.string().max(500).optional()
});

export const customerSchema = z.object({
  name: z.string().trim().min(1, "validation.name.required"),
  phone: z.string().regex(/^[0-9+\-() ]{7,20}$/, "validation.phone.invalid").optional(),
  email: z.string().email("validation.email.invalid").optional(),
  address: z.string().max(500).optional()
});

export const preferencesSchema = z.object({
  appearance: z.enum(APPEARANCE_MODES),
  locale: z.enum(LOCALES),
  branchId: id.optional()
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type MenuItemInput = z.infer<typeof menuItemSchema>;
