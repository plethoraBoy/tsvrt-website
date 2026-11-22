import { createHash } from "node:crypto";
import { Router } from "express";
import { codeForStatus, resolveRequestLocale, translate, type LocaleRequest } from "../nest/common/i18n.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { socket } from "../lib/socket.js";
import { reverseOrderStock } from "../lib/stock.js";
import { D } from "../nest/common/money.js";

const REFUND_SCOPE = "payments.refund";

class IdempotencyError extends Error {
  constructor(
    public readonly status: number,
    public readonly key: string
  ) {
    super(key);
  }
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map((entry) => stableStringify(entry)).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, entry]) => `${JSON.stringify(key)}:${stableStringify(entry)}`);
  return `{${entries.join(",")}}`;
}

function requestHash(payload: unknown): string {
  return createHash("sha256").update(stableStringify(payload)).digest("hex");
}

function jsonForStorage(value: unknown): string {
  return JSON.stringify(value, (_key, entry: unknown) => {
    if (typeof entry !== "object" || entry === null) return entry;
    const candidate = entry as { toFixed?: unknown; toString?: unknown };
    if (typeof candidate.toFixed === "function" && typeof candidate.toString === "function") {
      return Number(String(candidate.toString()));
    }
    return entry;
  });
}

async function withRefundIdempotency<T>(
  key: string | undefined,
  payload: unknown,
  handler: () => Promise<T>
): Promise<{ value: T; replayed: boolean }> {
  if (!key) return { value: await handler(), replayed: false };

  const hash = requestHash(payload);
  const scopeKey = { scope: REFUND_SCOPE, key };
  const where = { scope_key: scopeKey };
  const existing = await prisma.idempotencyKey.findUnique({ where });
  if (existing) {
    if (existing.requestHash !== hash) {
      throw new IdempotencyError(400, "api.errors.idempotencyPayloadMismatch");
    }
    if (existing.status !== "COMPLETED" || !existing.response) {
      throw new IdempotencyError(409, "api.errors.idempotencyInProgress");
    }
    return { value: JSON.parse(existing.response) as T, replayed: true };
  }

  try {
    await prisma.idempotencyKey.create({
      data: { scope: REFUND_SCOPE, key, requestHash: hash, status: "PENDING" },
    });
  } catch (error) {
    const code = typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
    if (code === "P2002") throw new IdempotencyError(409, "api.errors.idempotencyInProgress");
    throw error;
  }

  try {
    const value = await handler();
    await prisma.idempotencyKey.update({
      where,
      data: { status: "COMPLETED", response: jsonForStorage(value), resourceId: (value as { id?: unknown }).id ? String((value as { id: unknown }).id) : null },
    });
    return { value, replayed: false };
  } catch (error) {
    await prisma.idempotencyKey.deleteMany({ where: scopeKey });
    throw error;
  }
}

const router = Router();
router.use(requireAuth);

router.post("/", async (req, res) => {
  const { orderId, method, amount, reference } = req.body;
  const payment = await prisma.payment.create({ data: { orderId, method, amount, reference, status: "SUCCESS" } });
  // update order status if fully paid
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { payments: true } });
  if (order) {
    // `payments` already includes the row just created; adding `amount` again double-counts it.
    const paid = order.payments.reduce((sum, payment) => sum.plus(payment.amount), D(0));
    if (paid.gte(D(order.total).minus("0.01"))) {
      await prisma.order.update({ where: { id: orderId }, data: { status: "COMPLETED" } });
      if (order.tableId) await prisma.diningTable.update({ where: { id: order.tableId }, data: { status: "AVAILABLE" } }).catch(() => {});
    }
    // generate invoice if not exists
    const existing = await prisma.invoice.findUnique({ where: { orderId } });
    if (!existing) {
      const taxCfg = await prisma.taxConfig.findFirst({ where: { active: true } });
      const cgstRate = taxCfg?.cgst ?? 0;
      const sgstRate = taxCfg?.sgst ?? 0;
      const igstRate = taxCfg?.igst ?? 0;
      const subtotalNumber = Number(order.subtotal);
      const cgst = (subtotalNumber * Number(cgstRate)) / 100;
      const sgst = (subtotalNumber * Number(sgstRate)) / 100;
      const igst = (subtotalNumber * Number(igstRate)) / 100;
      const invNum = `INV-${Date.now()}`;
      await prisma.invoice.create({ data: { orderId, invoiceNumber: invNum, cgst, sgst, igst, subtotal: order.subtotal, total: order.total } });
    }
    if (order.branchId) socket.io?.to(`branch:${order.branchId}`).emit("order:updated", { id: order.id, status: "COMPLETED" });
  }
  res.status(201).json(payment);
});

router.get("/order/:orderId", async (req, res) => res.json(await prisma.payment.findMany({ where: { orderId: req.params.orderId } })));

router.post("/refund", async (req: any, res) => {
  try {
    const { orderId, amount, reason, userId } = req.body;
    const keyValue = req.headers["idempotency-key"];
    const key = typeof keyValue === "string" ? keyValue : undefined;
    const actorId = userId ?? req.user?.id ?? null;
    const result = await withRefundIdempotency(
      key,
      { input: { orderId, amount, reason }, userId: actorId },
      async () => {
        const order = await prisma.order.findUnique({
          where: { id: orderId },
          include: {
            payments: true,
            items: { include: { menuItem: { include: { recipes: { include: { items: true } } } } } },
          },
        });
        if (!order) throw new IdempotencyError(404, "api.errors.orderNotFound");

        const paid = order.payments.reduce((sum, payment) => sum.plus(payment.amount), D(0));
        const refundTotal = await prisma.refund.aggregate({
          where: { orderId },
          _sum: { amount: true },
        });
        const alreadyRefunded = D(refundTotal._sum.amount ?? 0);
        if (D(amount).gt(paid.minus(alreadyRefunded))) {
          throw new IdempotencyError(400, "api.errors.refundExceedsPaid");
        }

        return prisma.$transaction(async (tx) => {
          // Lock the order row so concurrent full refunds cannot both credit the same stock reversal.
          await tx.order.update({ where: { id: orderId }, data: { updatedAt: new Date() } });
          const created = await tx.refund.create({ data: { orderId, amount, reason, userId: actorId } });
          if (alreadyRefunded.plus(D(amount)).gte(D(order.total).minus("0.01"))) {
            await reverseOrderStock(tx, order, actorId ?? undefined);
          }
          return created;
        });
      }
    );

    if (result.replayed) res.setHeader("Idempotent-Replayed", "true");
    return res.status(201).json(result.value);
  } catch (error) {
    if (error instanceof IdempotencyError) {
      const locale = resolveRequestLocale(req as unknown as LocaleRequest);
      return res
        .status(error.status)
        .json({ code: codeForStatus(error.status), error: translate(locale, error.key) });
    }
    throw error;
  }
});

// tax configs
router.get("/tax-configs", async (_req, res) => res.json(await prisma.taxConfig.findMany()));
router.post("/tax-configs", async (req, res) => res.status(201).json(await prisma.taxConfig.create({ data: req.body })));
router.put("/tax-configs/:id", async (req, res) => res.json(await prisma.taxConfig.update({ where: { id: req.params.id }, data: req.body })));

// discounts
router.get("/discounts", async (_req, res) => res.json(await prisma.discount.findMany()));
router.post("/discounts", async (req, res) => res.status(201).json(await prisma.discount.create({ data: req.body })));

export default router;