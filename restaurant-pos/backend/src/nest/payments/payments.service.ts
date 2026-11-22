import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { D, str } from "../common/money";
import { PrismaService } from "../prisma/prisma.service";
import { IdempotencyService } from "../common/idempotency.service";
import { AuditService, AuditContext } from "../audit/audit.service";
import { ensureInvoiceForOrder } from "../common/invoice";
import { reverseOrderStock } from "../../lib/stock.js";
import { socket } from "../../lib/socket.js";
import type { AuthenticatedUser } from "../common/decorators/current-user.decorator";

export interface RecordPaymentInput {
  orderId: string;
  method: string;
  amount?: string | number;
  amountMinor?: number;
  reference?: string;
}

@Injectable()
export class PaymentsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(IdempotencyService) private readonly idempotency: IdempotencyService,
    @Inject(AuditService) private readonly audit: AuditService
  ) {}

  list(orderId: string) {
    return this.prisma.payment.findMany({ where: { orderId }, orderBy: { createdAt: "asc" } });
  }

  async record(input: RecordPaymentInput, idempotencyKey: string | undefined, user: AuthenticatedUser | undefined, context: AuditContext = {}) {
    const amount = input.amountMinor !== undefined ? D(input.amountMinor).dividedBy(100) : D(input.amount ?? 0);
    if (amount.lte(0)) throw new BadRequestException("Payment amount must be positive");

    const result = await this.idempotency.run("payments.record", idempotencyKey, input, async () => {
      const payment = await this.prisma.$transaction(async (tx) => {
        const created = await tx.payment.create({
          data: {
            orderId: input.orderId,
            method: input.method,
            amount: str(amount),
            reference: input.reference ?? null,
            status: "SUCCESS",
          },
        });

        const order = await tx.order.findUnique({
          where: { id: input.orderId },
          include: { payments: true, invoice: true },
        });
        if (!order) throw new BadRequestException("Order not found");

        // The reloaded `payments` list already contains the payment created above.
        // Adding `amount` again double-counts it and can complete the order early.
        const paid = order.payments.reduce((sum, candidate) => sum.plus(candidate.amount), D(0));
        if (paid.gte(D(order.total).minus("0.01"))) {
          await tx.order.update({ where: { id: order.id }, data: { status: "COMPLETED" } });
          if (order.tableId) {
            await tx.diningTable.update({ where: { id: order.tableId }, data: { status: "AVAILABLE" } }).catch(() => undefined);
          }
          if (!order.invoice) await ensureInvoiceForOrder(tx, order.id);
        }
        return created;
      });

      const order = await this.prisma.order.findUnique({ where: { id: input.orderId } });
      await this.audit.record("PAYMENT", "Order", input.orderId, { method: input.method, amount: amount.toNumber() }, { ...context, userId: user?.id });
      if (order?.branchId) socket.io?.to(`branch:${order.branchId}`).emit("order:updated", { id: order.id, status: order.status });
      return payment;
    });
    return result.value;
  }

  async refund(
    input: { orderId: string; amount: string | number; reason: string },
    user?: AuthenticatedUser,
    idempotencyKey?: string
  ) {
    const amount = D(input.amount);
    if (amount.lte(0)) throw new BadRequestException("Refund amount must be positive");

    const result = await this.idempotency.run(
      "payments.refund",
      idempotencyKey,
      { input, userId: user?.id ?? null },
      async () => {
        const order = await this.prisma.order.findUnique({
          where: { id: input.orderId },
          include: {
            payments: true,
            items: { include: { menuItem: { include: { recipes: { include: { items: true } } } } } },
          },
        });
        if (!order) throw new BadRequestException("Order not found");

        const paid = order.payments.reduce((sum, payment) => sum.plus(payment.amount), D(0));
        const refundTotal = await this.prisma.refund.aggregate({
          where: { orderId: input.orderId },
          _sum: { amount: true },
        });
        const alreadyRefunded = D(refundTotal._sum.amount ?? 0);
        if (amount.gt(paid.minus(alreadyRefunded))) {
          throw new BadRequestException("Refund exceeds the outstanding paid amount");
        }

        const refund = await this.prisma.$transaction(async (tx) => {
          // Lock the order row so concurrent full refunds cannot both credit the same stock reversal.
          await tx.order.update({ where: { id: input.orderId }, data: { updatedAt: new Date() } });
          const created = await tx.refund.create({
            data: {
              orderId: input.orderId,
              amount: str(amount),
              reason: input.reason,
              userId: user?.id ?? null,
            },
          });
          if (alreadyRefunded.plus(amount).gte(D(order.total).minus("0.01"))) {
            await reverseOrderStock(tx, order, user?.id);
          }
          return created;
        });

        await this.audit.record(
          "REFUND",
          "Order",
          input.orderId,
          { amount: amount.toNumber(), reason: input.reason },
          { userId: user?.id }
        );
        if (order.branchId) socket.io?.to(`branch:${order.branchId}`).emit("order:updated", { id: order.id, status: order.status });
        return refund;
      }
    );
    return result.value;
  }

  taxConfigs() {
    return this.prisma.taxConfig.findMany();
  }

  discounts() {
    return this.prisma.discount.findMany();
  }

  createTaxConfig(data: Record<string, unknown>) {
    return this.prisma.taxConfig.create({ data: data as any });
  }

  updateTaxConfig(id: string, data: Record<string, unknown>) {
    return this.prisma.taxConfig.update({ where: { id }, data: data as any });
  }

  createDiscount(data: Record<string, unknown>) {
    return this.prisma.discount.create({ data: data as any });
  }
}
