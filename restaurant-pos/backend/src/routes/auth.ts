import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { signAccess, signRefresh, verifyRefresh } from "../utils/jwt.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email }, include: { role: true, branch: true } });
  if (!user) return res.status(401).json({ message: "Invalid credentials" });
  const ok = await comparePassword(password, user.passwordHash);
  if (!ok) return res.status(401).json({ message: "Invalid credentials" });
  const payload = { sub: user.id, role: user.role.name, branchId: user.branchId };
  res.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role.name, branchId: user.branchId, branchName: user.branch?.name },
    accessToken: signAccess(payload),
    refreshToken: signRefresh(payload),
  });
});

router.post("/refresh", async (req, res) => {
  try {
    const payload = verifyRefresh(req.body.refreshToken);
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { role: true } });
    if (!user) return res.status(401).json({ message: "Invalid" });
    const p = { sub: user.id, role: user.role.name, branchId: user.branchId };
    res.json({ accessToken: signAccess(p), refreshToken: signRefresh(p) });
  } catch {
    res.status(401).json({ message: "Invalid refresh token" });
  }
});

router.get("/me", requireAuth, async (req: any, res) => {
  res.json({ user: req.user });
});

export default router;