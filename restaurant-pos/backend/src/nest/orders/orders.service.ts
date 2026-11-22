import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { D, calculateOrderTotals, str } from "../common/money";
import { PrismaService } from "../prisma/prisma.service";
import { IdempotencyService } from "../common/idempotency.service";
import { AuditService, AuditContext } from "../audit/audit.service";
import { ensureInvoiceForOrder } from "../common/invoice";
import { reverseOrderStock } from "../../lib/stock.js";
import { socket } from "../../lib/socket.js";
import { generateOrderNumber, isUniqueConstraintError, ORDER_NUMBER_MAX_RETRIES } from "../../lib/order-number.js";
import { DEFAULT_KITCHEN_STATION, isOrderItemStatus } from "../../lib/order-item-status.js";
import { randomUUID } from "crypto";
import type { AuthenticatedUser } from "../common/decorators/current-user.decorator";
import { ACTIVE_ORDER_STATUSES, isActiveOrderStatus } from "../floors/order-status";
import { groupForTable, MERGE_SETTING_PREFIX, parseMergeGroups } from "../floors/merge-state";
import type { CreateSplitsInput, LinkTableInput, SettleSplitInput } from "./orders.schemas";
import { splitByPercentages, splitEvenly, validateCustomAmounts } from "./split-allocation";
import { parseSplitPlan, serializeSplitPlan, splitSettingKey, type Split, type SplitPlan } from "./split-state";

interface OrderItemInput {
  menuItemId: string;
  variantName?: string;
  quantity: number;
  addons?: Array<{ name?: string; addonName?: string; price?: string | number; quantity?: number }>;
  discount?: string | number;
  notes?: string;
}

export interface CreateOrderInput {
  branchId: string;
  tableId?: string | null;
  customerId?: string | null;
  type?: string;
  items: OrderItemInput[];
  discount?: string | number;
  serviceCharge?: string | number;
  deliveryCharge?: string | number;
  notes?: string;
  interState?: boolean;
}

const ORDER_INCLUDE = {
  items: { include: { addons: true, menuItem: true } },
  table: true,
  customer: true,
  payments: true,
  kitchenTickets: true,
  invoice: true,
} satisfies Prisma.OrderInclude;

@Injectable()
export class OrdersService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(IdempotencyService) private readonly idempotency: IdempotencyService,
    @Inject(AuditService) private readonly audit: AuditService
  ) {}

  list(query: { branchId?: string; status?: string; type?: string }) {
    return this.prisma.order.findMany({
      where: {
        deletedAt: null,
        ...(query.branchId ? { branchId: query.branchId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(query.type ? { type: query.type } : {}),
      },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }

  get(id: string) {
    return this.prisma.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
  }

  async create(input: CreateOrderInput, user: AuthenticatedUser | undefined, idempotencyKey?: string, context: AuditContext = {}) {
    if (!input.items?.length) throw new BadRequestException("At least one item is required");
    if (input.items.some((item) => !Number.isInteger(Number(item.quantity)) || Number(item.quantity) <= 0)) {
      throw new BadRequestException("Item quantities must be positive integers");
    }

    const result = await this.idempotency.run("orders.create", idempotencyKey, input, async () => {
      const taxConfig = await this.prisma.taxConfig.findFirst({ where: { active: true } });
      const intraRate = taxConfig ? D(taxConfig.cgst).plus(taxConfig.sgst) : null;
      const interRate = taxConfig ? D(taxConfig.igst) : null;
      const interState = !!input.interState || (!!taxConfig && D(taxConfig.igst).gt(0));

      const menuIds = [...new Set(input.items.map((item) => item.menuItemId))];
      const menuItems = await this.prisma.menuItem.findMany({
        where: { id: { in: menuIds } },
        include: { variants: true, recipes: { include: { items: true } } },
      });
      const byId = new Map(menuItems.map((item) => [item.id, item]));

      const lineInputs = input.items.map((item) => {
        const menuItem = byId.get(item.menuItemId);
        if (!menuItem) throw new NotFoundException(`Menu item ${item.menuItemId} not found`);
        let unitPrice = D(menuItem.price);
        if (item.variantName) {
          const variant = menuItem.variants.find((candidate) => candidate.name === item.variantName);
          if (variant) unitPrice = unitPrice.plus(variant.priceDelta);
        }
        const addonTotal = (item.addons ?? []).reduce(
          (sum, addon) => sum.plus(D(addon.price ?? 0).times(addon.quantity ?? 1)),
          D(0)
        );
        const rate = interState ? (interRate ?? D(menuItem.taxRate)) : (intraRate ?? D(menuItem.taxRate));
        return { unitPrice, addonTotal, quantity: Number(item.quantity), discount: item.discount ?? 0, taxRate: rate, interState };
      });

      let totals;
      try {
        totals = calculateOrderTotals(lineInputs, {
          orderDiscount: input.discount ?? 0,
          serviceCharge: input.serviceCharge ?? 0,
          deliveryCharge: input.deliveryCharge ?? 0,
          interState,
        });
      } catch (error) {
        if (error instanceof Error && error.message === "order.discountTooHigh") {
          throw new BadRequestException("order.discountTooHigh");
        }
        throw error;
      }

      const itemCreates = input.items.map((item, index) => {
        const menuItem = byId.get(item.menuItemId)!;
        const line = totals.lines[index];
        const unitPrice = lineInputs[index].unitPrice.plus(lineInputs[index].addonTotal);
        return {
          menuItemId: item.menuItemId,
          variantName: item.variantName ?? null,
          quantity: Number(item.quantity),
          unitPrice: str(unitPrice),
          discount: str(line.discount),
          tax: str(line.tax.total),
          total: str(line.total),
          notes: item.notes ?? null,
          addons: {
            create: (item.addons ?? []).map((addon) => ({
              addonName: addon.name ?? addon.addonName ?? "Addon",
              price: str(D(addon.price ?? 0)),
              quantity: addon.quantity ?? 1,
            })),
          },
          _station: menuItem.station,
        };
      });

      const stations = new Set(itemCreates.map((item) => item._station || DEFAULT_KITCHEN_STATION));
      const consumption = new Map<string, Prisma.Decimal>();
      for (const item of input.items) {
        const menuItem = byId.get(item.menuItemId);
        for (const recipe of menuItem?.recipes ?? []) {
          for (const recipeItem of recipe.items) {
            const quantity = D(recipeItem.quantity).times(item.quantity);
            const previous = consumption.get(recipeItem.ingredientId) ?? D(0);
            consumption.set(recipeItem.ingredientId, previous.plus(quantity));
          }
        }
      }

      // Every item that is prepared gets a kitchen ticket (grouped by station).
      // There is no "digital only" order type in this schema, so all order
      // types - DINE_IN, TAKEAWAY, DELIVERY, COUNTER and ONLINE - are ticketed.
      const ticketStations = [...stations];
      let order: Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;
      for (let attempt = 0; ; attempt += 1) {
        try {
          order = await this.prisma.$transaction(async (tx) => {
            const created = await tx.order.create({
              data: {
                orderNumber: generateOrderNumber(),
                branchId: input.branchId,
                tableId: input.tableId ?? null,
                customerId: input.customerId ?? null,
                type: input.type ?? "DINE_IN",
                subtotal: str(totals.subtotal),
                discount: str(totals.discount),
                tax: str(totals.tax),
                serviceCharge: str(totals.serviceCharge),
                deliveryCharge: str(totals.deliveryCharge),
                total: str(totals.total),
                notes: input.notes ?? null,
                createdById: user?.id ?? null,
                items: {
                  create: itemCreates.map(({ _station: _ignored, ...item }) => item),
                },
              },
              include: ORDER_INCLUDE,
            });

            await tx.kitchenTicket.createMany({
              data: ticketStations.map((station) => ({ orderId: created.id, station })),
            });

            if (input.tableId && (!input.type || input.type === "DINE_IN")) {
              await tx.diningTable.update({ where: { id: input.tableId }, data: { status: "OCCUPIED" } });
            }

            for (const [ingredientId, quantity] of consumption) {
              await tx.inventory.upsert({
                where: { branchId_ingredientId: { branchId: input.branchId, ingredientId } },
                update: { quantity: { decrement: str(quantity) } },
                create: { branchId: input.branchId, ingredientId, quantity: str(quantity.negated()) },
              });
            }
            return created;
          });
          break;
        } catch (error) {
          if (!isUniqueConstraintError(error) || attempt >= ORDER_NUMBER_MAX_RETRIES) throw error;
        }
      }

      await this.audit.record(
        "CREATE",
        "Order",
        order.id,
        { orderNumber: order.orderNumber, total: totals.total.toNumber(), cgst: totals.cgst.toNumber(), sgst: totals.sgst.toNumber(), igst: totals.igst.toNumber() },
        { ...context, userId: user?.id }
      );

      socket.io?.to(`branch:${order.branchId}`).emit("order:new", order);
      socket.io?.to(`kitchen:${order.branchId}`).emit("order:new", order);
      return order;
    });
    return result.value;
  }

  async updateStatus(id: string, status: string, reason?: string, context: AuditContext = {}) {
    const allowed = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED", "CANCELLED"];
    if (!allowed.includes(status)) throw new BadRequestException("Invalid order status");

    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: { include: { menuItem: { include: { recipes: { include: { items: true } } } } } },
        table: true,
      },
    });
    if (!order) throw new NotFoundException(`Order ${id} not found`);

    const shouldReverseStock = status === "CANCELLED" && order.status !== "CANCELLED";
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.order.update({ where: { id }, data: { status } });
      if (shouldReverseStock) await reverseOrderStock(tx, order, context.userId);
      if ((status === "COMPLETED" || status === "CANCELLED") && order.tableId) {
        await tx.diningTable.update({ where: { id: order.tableId }, data: { status: "AVAILABLE" } }).catch(() => undefined);
      }
      return result;
    });

    await this.audit.record("STATUS", "Order", id, { status, reason }, context);
    socket.io?.to(`branch:${order.branchId}`).emit("order:updated", updated);
    socket.io?.to(`kitchen:${order.branchId}`).emit("order:updated", updated);
    return updated;
  }

  async updateItemStatus(orderId: string, orderItemId: string, status: string, context: AuditContext = {}) {
    if (!isOrderItemStatus(status)) throw new BadRequestException("Invalid order item status");

    const item = await this.prisma.orderItem.findUnique({ where: { id: orderItemId }, include: { order: true } });
    if (!item || item.orderId !== orderId) {
      throw new NotFoundException(`Order item ${orderItemId} not found in order ${orderId}`);
    }

    const updated = await this.prisma.orderItem.update({ where: { id: item.id }, data: { status } });
    await this.audit.record(
      "STATUS",
      "OrderItem",
      updated.id,
      { orderId, status, previousStatus: item.status },
      context
    );

    const branchId = item.order.branchId;
    if (branchId) {
      const payload = { id: orderId, status: item.order.status, itemId: updated.id, itemStatus: updated.status };
      socket.io?.to(`branch:${branchId}`).emit("order:updated", payload);
      socket.io?.to(`kitchen:${branchId}`).emit("order:updated", payload);
      socket.io?.to(`kitchen:${branchId}`).emit("item:updated", payload);
    }
    return updated;
  }

  cancel(id: string, context: AuditContext = {}) {
    return this.updateStatus(id, "CANCELLED", "Cancelled by user", context);
  }

  private async recomputeTableStatus(tx: Prisma.TransactionClient, tableId: string | null): Promise<void> {
    if (!tableId) return;
    const table = await tx.diningTable.findUnique({ where: { id: tableId } });
    if (!table) return;

    const settings = await tx.setting.findMany({ where: { key: { startsWith: MERGE_SETTING_PREFIX } } });
    const groups = settings.flatMap((setting) => parseMergeGroups(setting.value));
    const group = groupForTable(groups, tableId);
    if (group && group.primaryTableId !== tableId) {
      await tx.diningTable.update({ where: { id: tableId }, data: { status: "MERGED" } });
      return;
    }

    const orders = await tx.order.findMany({ where: { tableId, deletedAt: null }, select: { status: true } });
    const active = orders.some((order) => isActiveOrderStatus(order.status));
    await tx.diningTable.update({ where: { id: tableId }, data: { status: active ? "OCCUPIED" : "AVAILABLE" } });
  }

  async listOrdersByTables(tableIds: string[]) {
    if (tableIds.length === 0) return [];
    const orders = await this.prisma.order.findMany({
      where: {
        tableId: { in: tableIds },
        deletedAt: null,
        status: { in: [...ACTIVE_ORDER_STATUSES] },
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        type: true,
        total: true,
        tableId: true,
        createdAt: true,
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return orders.map(({ _count, ...order }) => ({ ...order, itemCount: _count.items }));
  }

  async linkTable(orderId: string, input: LinkTableInput, context: AuditContext = {}) {
    const result = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { id: orderId, deletedAt: null } });
      if (!order) throw new NotFoundException(`Order ${orderId} not found`);

      const table = await tx.diningTable.findUnique({ where: { id: input.tableId }, include: { floor: true } });
      if (!table) throw new NotFoundException(`Dining table ${input.tableId} not found`);
      if (table.floor.branchId !== order.branchId) throw new BadRequestException("Order and table must belong to the same branch");

      const previousTableId = order.tableId;
      const updated = await tx.order.update({ where: { id: orderId }, data: { tableId: input.tableId } });
      if (previousTableId && previousTableId !== input.tableId) await this.recomputeTableStatus(tx, previousTableId);
      await this.recomputeTableStatus(tx, input.tableId);
      return { updated, previousTableId };
    });

    await this.audit.record("UPDATE", "Order", orderId, { tableId: input.tableId, previousTableId: result.previousTableId }, context);
    socket.io?.to(`branch:${result.updated.branchId}`).emit("order:updated", result.updated);
    return result.updated;
  }

  async unlinkTable(orderId: string, context: AuditContext = {}) {
    const result = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { id: orderId, deletedAt: null } });
      if (!order) throw new NotFoundException(`Order ${orderId} not found`);
      if (!order.tableId) return order;

      const previousTableId = order.tableId;
      const updated = await tx.order.update({ where: { id: orderId }, data: { tableId: null } });
      await this.recomputeTableStatus(tx, previousTableId);
      return updated;
    });

    await this.audit.record("UPDATE", "Order", orderId, { tableId: null }, context);
    socket.io?.to(`branch:${result.branchId}`).emit("order:updated", result);
    return result;
  }

  async transferTable(orderId: string, toTableId: string, context: AuditContext = {}) {
    return this.linkTable(orderId, { tableId: toTableId }, context);
  }

  async createSplits(orderId: string, input: CreateSplitsInput, context: AuditContext = {}) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, deletedAt: null } });
    if (!order) throw new NotFoundException(`Order ${orderId} not found`);

    const totalMinor = Math.round(Number(order.total) * 100);
    if (totalMinor <= 0) throw new BadRequestException("Order total must be greater than zero");

    let allocations: number[];
    if (input.mode === "EQUAL") {
      allocations = splitEvenly(totalMinor, input.splits.length);
    } else if (input.mode === "PERCENTAGE") {
      allocations = splitByPercentages(totalMinor, input.splits.map((split) => split.percentage ?? 0));
    } else {
      allocations = input.splits.map((split) => split.amountMinor ?? 0);
      if (!validateCustomAmounts(totalMinor, allocations)) {
        throw new BadRequestException("Custom split amounts must add up to the order total");
      }
    }

    const now = new Date().toISOString();
    const splits: Split[] = input.splits.map((split, index) => ({
      id: randomUUID(),
      label: split.label ?? null,
      amountMinor: allocations[index] ?? 0,
      percentage: input.mode === "PERCENTAGE" ? split.percentage ?? null : null,
      settled: false,
      method: null,
      reference: null,
      settledAt: null,
    }));
    const plan: SplitPlan = { orderId, totalMinor, splits, createdAt: now, updatedAt: now };
    const key = splitSettingKey(orderId);
    const value = serializeSplitPlan(plan);
    await this.prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });

    await this.audit.record("CREATE", "OrderSplit", orderId, { mode: input.mode, splits }, context);
    return plan;
  }

  async getSplits(orderId: string) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, deletedAt: null } });
    if (!order) throw new NotFoundException(`Order ${orderId} not found`);

    const setting = await this.prisma.setting.findUnique({ where: { key: splitSettingKey(orderId) } });
    const plan = parseSplitPlan(setting?.value);
    if (plan) return plan;

    const emptyTimestamp = new Date(0).toISOString();
    return {
      orderId,
      totalMinor: Math.round(Number(order.total) * 100),
      splits: [],
      createdAt: emptyTimestamp,
      updatedAt: emptyTimestamp,
    } satisfies SplitPlan;
  }

  async settleSplit(
    orderId: string,
    splitId: string,
    input: SettleSplitInput,
    context: AuditContext = {},
    idempotencyKey?: string
  ) {
    // A deterministic key protects clients that do not send Idempotency-Key
    // (the existing split UI does not) from double-settling a split.
    const scope = "orders.settleSplit";
    const result = await this.idempotency.run(
      scope,
      idempotencyKey ?? `${orderId}:${splitId}`,
      { orderId, splitId, input },
      async () => {
        const { plan: updatedPlan, settled } = await this.prisma.$transaction(async (tx) => {
          const key = splitSettingKey(orderId);
          const setting = await tx.setting.findUnique({ where: { key } });
          const plan = parseSplitPlan(setting?.value);
          if (!plan || !setting) throw new NotFoundException(`No split plan found for order ${orderId}`);

          const index = plan.splits.findIndex((split) => split.id === splitId);
          if (index < 0) throw new NotFoundException(`Split ${splitId} not found`);
          if (plan.splits[index].settled) throw new BadRequestException("Split is already settled");

          const order = await tx.order.findFirst({ where: { id: orderId, deletedAt: null } });
          if (!order) throw new NotFoundException(`Order ${orderId} not found`);

          const currentTotalMinor = Math.round(Number(order.total) * 100);
          if (currentTotalMinor !== plan.totalMinor) {
            throw new BadRequestException("Order total changed since splits were created; recreate the split plan");
          }
          const alreadySettledMinor = plan.splits
            .filter((split) => split.settled)
            .reduce((sum, split) => sum + split.amountMinor, 0);
          if (alreadySettledMinor + plan.splits[index].amountMinor > plan.totalMinor) {
            throw new BadRequestException("Settled split amounts exceed the order total");
          }

          const updatedAt = new Date().toISOString();
          const settledSplit: Split = {
            ...plan.splits[index],
            settled: true,
            method: input.method,
            reference: input.reference ?? null,
            settledAt: updatedAt,
          };
          const nextPlan: SplitPlan = {
            ...plan,
            splits: plan.splits.map((split, position) => (position === index ? settledSplit : split)),
            updatedAt,
          };

          // Optimistic concurrency guard: two simultaneous settles cannot both
          // claim the same split or write conflicting plans.
          const claimed = await tx.setting.updateMany({
            where: { key, value: setting.value },
            data: { value: serializeSplitPlan(nextPlan) },
          });
          if (claimed.count !== 1) throw new ConflictException("Split plan changed concurrently; retry the request");

          const amount = D(settledSplit.amountMinor).dividedBy(100);
          if (amount.gt(0)) {
            await tx.payment.create({
              data: {
                orderId,
                method: input.method,
                amount: str(amount),
                reference: input.reference ? `split:${splitId} | ${input.reference}` : `split:${splitId}`,
                status: "SUCCESS",
              },
            });
          }

          if (nextPlan.splits.every((split) => split.settled)) {
            const settledMinor = nextPlan.splits.reduce((sum, split) => sum + split.amountMinor, 0);
            if (settledMinor !== plan.totalMinor) {
              throw new BadRequestException("Split amounts do not add up to the order total");
            }
            await tx.order.update({ where: { id: orderId }, data: { status: "COMPLETED" } });
            if (order.tableId) {
              await tx.diningTable.update({ where: { id: order.tableId }, data: { status: "AVAILABLE" } }).catch(() => undefined);
            }
            await ensureInvoiceForOrder(tx, orderId);
          }
          return { plan: nextPlan, settled: settledSplit };
        });

        await this.audit.record(
          "UPDATE",
          "OrderSplit",
          orderId,
          { splitId, amountMinor: settled.amountMinor, method: input.method, reference: input.reference },
          context
        );
        const order = await this.prisma.order.findUnique({ where: { id: orderId } });
        if (order?.branchId) {
          socket.io?.to(`branch:${order.branchId}`).emit("order:updated", { id: order.id, status: order.status });
        }
        return updatedPlan;
      }
    );
    return result.value;
  }
}
