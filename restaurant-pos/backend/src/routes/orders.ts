import { Router, type Request, type Response } from "express";
import { codeForStatus, resolveRequestLocale, translate, type LocaleRequest } from "../nest/common/i18n.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { socket } from "../lib/socket.js";
import { reverseOrderStock } from "../lib/stock.js";
import { generateOrderNumber, isUniqueConstraintError, ORDER_NUMBER_MAX_RETRIES } from "../lib/order-number.js";
import { DEFAULT_KITCHEN_STATION, isOrderItemStatus } from "../lib/order-item-status.js";

const router = Router();
router.use(requireAuth);

function routeError(req: Request, res: Response, status: number, key: string) {
  const locale = resolveRequestLocale(req as unknown as LocaleRequest);
  return res.status(status).json({ code: codeForStatus(status), error: translate(locale, key) });
}

router.get("/", async (req, res) => {
  const branchId = req.query.branchId as string;
  const status = req.query.status as string;
  const type = req.query.type as string;
  const where: any = {};
  if (branchId) where.branchId = branchId;
  if (status) where.status = status;
  if (type) where.type = type;
  const orders = await prisma.order.findMany({
    where,
    include: { items: { include: { addons: true, menuItem: true } }, table: true, customer: true, payments: true, kitchenTickets: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  res.json(orders);
});

router.get("/:id", async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: { include: { addons: true, menuItem: true } }, table: true, customer: true, payments: true, kitchenTickets: true, invoice: true },
  });
  res.json(order);
});

router.post("/", async (req: any, res) => {
  const {
    branchId, tableId, customerId, type, items, discount, serviceCharge, deliveryCharge, notes, taxConfigId,
  } = req.body;

  // compute subtotal & tax
  let subtotal = 0;
  let tax = 0;
  const itemCreates: any[] = [];
  const stations = new Set<string>();
  for (const it of items) {
    const mi = await prisma.menuItem.findUnique({ where: { id: it.menuItemId }, include: { variants: true } });
    if (!mi) continue;
    stations.add(mi.station || DEFAULT_KITCHEN_STATION);
    let unitPrice = Number(mi.price);
    if (it.variantName) {
      const v = mi.variants.find((x) => x.name === it.variantName);
      if (v) unitPrice += Number(v.priceDelta);
    }
    const addonsTotal = (it.addons || []).reduce((s: number, a: any) => s + (a.price || 0) * (a.quantity || 1), 0);
    const lineSubtotal = (unitPrice + addonsTotal) * it.quantity;
    const lineTax = lineSubtotal * (Number(mi.taxRate || 0) / 100);
    subtotal += lineSubtotal;
    tax += lineTax;
    itemCreates.push({
      menuItemId: it.menuItemId,
      variantName: it.variantName,
      quantity: it.quantity,
      unitPrice: unitPrice + addonsTotal,
      discount: it.discount || 0,
      tax: lineTax,
      total: lineSubtotal + lineTax - (it.discount || 0),
      notes: it.notes,
      addons: { create: (it.addons || []).map((a: any) => ({ addonName: a.name, price: a.price, quantity: a.quantity || 1 })) },
    });
  }

  const disc = discount || 0;
  const sc = serviceCharge || 0;
  const dc = deliveryCharge || 0;
  const total = subtotal - disc + tax + sc + dc;

  // Order and its kitchen tickets are written together: an order can never
  // exist without tickets for every station that needs preparation.
  let order: any;
  for (let attempt = 0; ; attempt += 1) {
    try {
      order = await prisma.$transaction(async (tx) => {
        const created = await tx.order.create({
          data: {
            orderNumber: generateOrderNumber(),
            branchId,
            tableId: tableId || null,
            customerId: customerId || null,
            type: type || "DINE_IN",
            subtotal,
            discount: disc,
            tax,
            serviceCharge: sc,
            deliveryCharge: dc,
            total,
            notes,
            createdById: req.user?.id,
            items: { create: itemCreates },
          },
          include: { items: { include: { addons: true, menuItem: true } }, table: true, customer: true },
        });
        await tx.kitchenTicket.createMany({
          data: [...stations].map((station) => ({ orderId: created.id, station })),
        });
        return created;
      });
      break;
    } catch (error) {
      if (!isUniqueConstraintError(error) || attempt >= ORDER_NUMBER_MAX_RETRIES) throw error;
    }
  }

  // table status
  if (tableId && (type === "DINE_IN" || !type)) {
    await prisma.diningTable.update({ where: { id: tableId }, data: { status: "OCCUPIED" } });
  }

  // inventory deduction
  for (const it of items) {
    const mi = await prisma.menuItem.findUnique({ where: { id: it.menuItemId }, include: { recipes: { include: { items: true } } } });
    const recipe = mi?.recipes?.[0];
    if (recipe) {
      for (const ri of recipe.items) {
        const qty = Number(ri.quantity) * it.quantity;
        await prisma.inventory.upsert({
          where: { branchId_ingredientId: { branchId, ingredientId: ri.ingredientId } },
          update: { quantity: { decrement: qty } },
          create: { branchId, ingredientId: ri.ingredientId, quantity: -qty },
        });
      }
    }
  }

  // emit
  socket.io?.to(`branch:${branchId}`).emit("order:new", order);
  socket.io?.to(`kitchen:${branchId}`).emit("order:new", order);

  res.status(201).json(order);
});

router.patch("/:id/status", async (req: any, res) => {
  const { status } = req.body;
  const existing = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: { include: { menuItem: { include: { recipes: { include: { items: true } } } } } } },
  });
  if (!existing) return routeError(req, res, 404, "api.errors.orderNotFound");

  const order = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({ where: { id: existing.id }, data: { status } });
    if (status === "CANCELLED" && existing.status !== "CANCELLED") {
      await reverseOrderStock(tx, existing, req.user?.id);
    }
    if ((status === "COMPLETED" || status === "CANCELLED") && existing.tableId) {
      await tx.diningTable.update({ where: { id: existing.tableId }, data: { status: "AVAILABLE" } }).catch(() => {});
    }
    return updated;
  });

  if (existing.branchId) {
    socket.io?.to(`branch:${existing.branchId}`).emit("order:updated", order);
    socket.io?.to(`kitchen:${existing.branchId}`).emit("order:updated", order);
  }
  res.json(order);
});

router.patch("/:id/items/:itemId/status", async (req, res) => {
  const { status } = req.body;
  if (!isOrderItemStatus(status)) return routeError(req, res, 400, "api.errors.invalidOrderItemStatus");
  const item = await prisma.orderItem.findUnique({
    where: { id: req.params.itemId },
    include: { order: true },
  });
  if (!item || item.orderId !== req.params.id) return routeError(req, res, 404, "api.errors.orderItemNotFound");
  const updated = await prisma.orderItem.update({ where: { id: item.id }, data: { status } });
  if (item.order.branchId) {
    const payload = { id: item.orderId, status: item.order.status, itemId: updated.id, itemStatus: updated.status };
    socket.io?.to(`branch:${item.order.branchId}`).emit("order:updated", payload);
    socket.io?.to(`kitchen:${item.order.branchId}`).emit("order:updated", payload);
  }
  res.json(updated);
});

router.post("/:id/cancel", async (req: any, res) => {
  const existing = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: { include: { menuItem: { include: { recipes: { include: { items: true } } } } } } },
  });
  if (!existing) return routeError(req, res, 404, "api.errors.orderNotFound");

  const order = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({ where: { id: existing.id }, data: { status: "CANCELLED" } });
    if (existing.status !== "CANCELLED") await reverseOrderStock(tx, existing, req.user?.id);
    if (existing.tableId) {
      await tx.diningTable.update({ where: { id: existing.tableId }, data: { status: "AVAILABLE" } }).catch(() => {});
    }
    return updated;
  });

  res.json(order);
});

export default router;