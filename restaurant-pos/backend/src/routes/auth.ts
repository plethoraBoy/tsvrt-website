import { Router, type Response } from "express";
import { resolveRequestLocale, translate, type Locale, type LocaleRequest } from "../nest/common/i18n.js";
import { prisma } from "../lib/prisma.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { signAccess, signRefresh, verifyRefresh } from "../utils/jwt.js";
import { requireAuth } from "../middleware/auth.js";
import { toPublicUser } from "../utils/public-user.js";
import { normalizeLoginIdentifier } from "../utils/user-identifier.js";

const router = Router();

function authFailure(res: Response, status: number, key: string, locale: Locale) {
  return res.status(status).json({ code: "unauthorized", message: translate(locale, key) });
}

router.post("/login", async (req, res) => {
  const locale = resolveRequestLocale(req as unknown as LocaleRequest);
  const { email, identifier, password } = req.body;
  const raw = String(identifier ?? email ?? "").trim();
  const normalized = normalizeLoginIdentifier(raw);
  const user = await prisma.user.findFirst({
    where: {
      active: true,
      deletedAt: null,
      OR: [...(raw ? [{ email: raw }] : []), { email: normalized }, { username: normalized }],
    },
    include: { role: true, branch: true },
  });
  if (!user) return authFailure(res, 401, "api.errors.invalidCredentials", locale);
  const ok = await comparePassword(password, user.passwordHash);
  if (!ok) return authFailure(res, 401, "api.errors.invalidCredentials", locale);
  const payload = { sub: user.id, role: user.role.name, branchId: user.branchId };
  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username ?? null,
      role: user.role.name,
      branchId: user.branchId,
      branchName: user.branch?.name ?? null,
    },
    accessToken: signAccess(payload),
    refreshToken: signRefresh(payload),
  });
});

router.post("/refresh", async (req, res) => {
  const locale = resolveRequestLocale(req as unknown as LocaleRequest);
  try {
    const payload = verifyRefresh(req.body.refreshToken);
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { role: true } });
    if (!user) return authFailure(res, 401, "api.errors.unauthorized", locale);
    const p = { sub: user.id, role: user.role.name, branchId: user.branchId };
    res.json({ accessToken: signAccess(p), refreshToken: signRefresh(p) });
  } catch {
    authFailure(res, 401, "api.errors.invalidRefreshToken", locale);
  }
});

router.get("/me", requireAuth, async (req: any, res) => {
  res.json({ user: toPublicUser(req.user) });
});

export default router;