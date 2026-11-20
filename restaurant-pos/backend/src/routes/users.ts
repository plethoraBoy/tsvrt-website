import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { hashPassword } from "../utils/password.js";

const router = Router();
router.use(requireAuth);

router.get("/roles", async (_req, res) => res.json(await prisma.role.findMany({ include: { rolePerms: { include: { permission: true } } } })));
router.get("/", async (_req, res) => res.json(await prisma.user.findMany({ include: { role: true, branch: true } })));
router.post("/", requirePermission("manage_staff"), async (req, res) => {
  const { password, ...rest } = req.body;
  const user = await prisma.user.create({ data: { ...rest, passwordHash: await hashPassword(password || "password123") } });
  res.status(201).json(user);
});
router.put("/:id", requirePermission("manage_staff"), async (req, res) => {
  const { password, ...rest } = req.body;
  const data: any = { ...rest };
  if (password) data.passwordHash = await hashPassword(password);
  res.json(await prisma.user.update({ where: { id: req.params.id }, data }));
});
router.delete("/:id", requirePermission("manage_staff"), async (req, res) => { await prisma.user.delete({ where: { id: req.params.id } }); res.status(204).end(); });

// shifts
router.get("/shifts", async (req, res) => {
  const branchId = req.query.branchId as string;
  res.json(await prisma.shift.findMany({ where: branchId ? { branchId } : undefined, include: { user: true }, orderBy: { startTime: "desc" } }));
});
router.post("/shifts", async (req, res) => res.status(201).json(await prisma.shift.create({ data: req.body })));
router.put("/shifts/:id", async (req, res) => res.json(await prisma.shift.update({ where: { id: req.params.id }, data: req.body })));

// attendance
router.get("/attendance", async (req, res) => {
  const userId = req.query.userId as string;
  res.json(await prisma.attendance.findMany({ where: userId ? { userId } : undefined, include: { user: true }, orderBy: { clockIn: "desc" } }));
});
router.post("/attendance/clock-in", async (req, res) => res.status(201).json(await prisma.attendance.create({ data: req.body })));
router.post("/attendance/:id/clock-out", async (req, res) => res.json(await prisma.attendance.update({ where: { id: req.params.id }, data: { clockOut: new Date() } })));

export default router;