import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (_req, res) => res.json(await prisma.ingredient.findMany({ include: { inventories: true } })));
router.post("/", async (req, res) => res.status(201).json(await prisma.ingredient.create({ data: req.body })));
router.put("/:id", async (req, res) => res.json(await prisma.ingredient.update({ where: { id: req.params.id }, data: req.body })));
router.delete("/:id", async (req, res) => { await prisma.ingredient.delete({ where: { id: req.params.id } }); res.status(204).end(); });

// inventory per branch
router.get("/inventory", async (req, res) => {
  const branchId = req.query.branchId as string;
  res.json(await prisma.inventory.findMany({ where: branchId ? { branchId } : undefined, include: { ingredient: true, branch: true } }));
});
router.post("/inventory/adjust", async (req, res) => {
  const { branchId, ingredientId, quantity, type, reason, userId } = req.body;
  const inv = await prisma.inventory.upsert({
    where: { branchId_ingredientId: { branchId, ingredientId } },
    update: { quantity: { increment: quantity } },
    create: { branchId, ingredientId, quantity },
  });
  await prisma.stockAdjustment.create({ data: { branchId, ingredientId, quantity, type, reason, userId } });
  res.json(inv);
});
router.post("/inventory/set", async (req, res) => {
  const { branchId, ingredientId, quantity } = req.body;
  const inv = await prisma.inventory.upsert({
    where: { branchId_ingredientId: { branchId, ingredientId } },
    update: { quantity },
    create: { branchId, ingredientId, quantity },
  });
  res.json(inv);
});

// suppliers
router.get("/suppliers", async (_req, res) => res.json(await prisma.supplier.findMany()));
router.post("/suppliers", async (req, res) => res.status(201).json(await prisma.supplier.create({ data: req.body })));
router.put("/suppliers/:id", async (req, res) => res.json(await prisma.supplier.update({ where: { id: req.params.id }, data: req.body })));
router.delete("/suppliers/:id", async (req, res) => { await prisma.supplier.delete({ where: { id: req.params.id } }); res.status(204).end(); });

// purchase orders
router.get("/purchase-orders", async (_req, res) => res.json(await prisma.purchaseOrder.findMany({ include: { supplier: true, items: { include: { ingredient: true } } } })));
router.post("/purchase-orders", async (req, res) => {
  const { items, ...rest } = req.body;
  const po = await prisma.purchaseOrder.create({ data: { ...rest, items: { create: items } } });
  res.status(201).json(po);
});
router.put("/purchase-orders/:id", async (req, res) => res.json(await prisma.purchaseOrder.update({ where: { id: req.params.id }, data: req.body })));

export default router;