import { describe, expect, it } from "vitest";
import {
  createOrderSchema,
  loginSchema,
  recordPaymentSchema,
  refundSchema,
  taxRuleSchema
} from "../src/index.js";

const taxRule = {
  cgstRate: 2.5,
  sgstRate: 2.5,
  igstRate: 0,
  mode: "EXCLUSIVE" as const,
  interState: false
};

describe("shared validation schemas", () => {
  it("normalizes login email and rejects weak passwords", () => {
    expect(loginSchema.parse({ email: " Admin@POS.com ", password: "password123" })).toEqual({
      email: "admin@pos.com",
      password: "password123"
    });
    expect(loginSchema.safeParse({ email: "bad", password: "x" }).success).toBe(false);
  });

  it("requires a uuid idempotency key for orders and payments", () => {
    const key = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
    const result = createOrderSchema.safeParse({
      branchId: "branch-1",
      type: "DINE_IN",
      idempotencyKey: key,
      items: [
        {
          menuItemId: "item-1",
          addonIds: [],
          quantity: 1,
          unitPriceMinor: 19900,
          addonTotalMinor: 0,
          taxRule
        }
      ]
    });
    expect(result.success).toBe(true);
    expect(recordPaymentSchema.safeParse({ orderId: "o1", method: "CASH", amountMinor: 100, idempotencyKey: key }).success).toBe(true);
    expect(recordPaymentSchema.safeParse({ orderId: "o1", method: "CASH", amountMinor: 100, idempotencyKey: "nope" }).success).toBe(false);
  });

  it("requires explicit refund permission", () => {
    expect(refundSchema.safeParse({ orderId: "o1", amountMinor: 100, reason: "Duplicate charge", permission: "payments.refund" }).success).toBe(true);
    expect(refundSchema.safeParse({ orderId: "o1", amountMinor: 100, reason: "Duplicate charge", permission: "orders.read" }).success).toBe(false);
  });

  it("rejects impossible tax rates", () => {
    expect(taxRuleSchema.safeParse({ ...taxRule, cgstRate: 101 }).success).toBe(false);
  });
});
