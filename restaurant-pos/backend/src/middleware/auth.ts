import type { Request, Response, NextFunction } from "express";
import { codeForStatus, resolveRequestLocale, translate, type LocaleRequest } from "../nest/common/i18n.js";
import { verifyAccess } from "../utils/jwt.js";
import { prisma } from "../lib/prisma.js";

export interface AuthRequest extends Request {
  user?: any;
}

function reject(res: Response, status: number, key: string, locale: ReturnType<typeof resolveRequestLocale>) {
  return res.status(status).json({ code: codeForStatus(status), message: translate(locale, key) });
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const locale = resolveRequestLocale(req as unknown as LocaleRequest);
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return reject(res, 401, "api.errors.unauthorized", locale);
  try {
    const payload = verifyAccess(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { role: true, branch: true } });
    if (!user || !user.active) return reject(res, 401, "api.errors.unauthorized", locale);
    req.user = user;
    next();
  } catch {
    return reject(res, 401, "api.errors.invalidToken", locale);
  }
}

export function requirePermission(key: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const locale = resolveRequestLocale(req as unknown as LocaleRequest);
    const user = req.user;
    if (!user) return reject(res, 401, "api.errors.unauthorized", locale);
    if (user.role?.name === "Super Admin" || user.role?.name === "Restaurant Owner") return next();
    // check permission via rolePerms
    prisma.rolePermission
      .findFirst({ where: { roleId: user.roleId, permission: { key } } })
      .then((rp) => {
        if (!rp) return reject(res, 403, "api.errors.forbidden", locale);
        next();
      })
      .catch(() => reject(res, 500, "api.errors.internal", locale));
  };
}
