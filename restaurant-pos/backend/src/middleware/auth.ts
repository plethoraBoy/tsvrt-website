import type { Request, Response, NextFunction } from "express";
import { verifyAccess } from "../utils/jwt.js";
import { prisma } from "../lib/prisma.js";

export interface AuthRequest extends Request {
  user?: any;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Unauthorized" });
  try {
    const payload = verifyAccess(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { role: true, branch: true } });
    if (!user || !user.active) return res.status(401).json({ message: "Unauthorized" });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
}

export function requirePermission(key: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    if (user.role?.name === "Super Admin" || user.role?.name === "Restaurant Owner") return next();
    // check permission via rolePerms
    prisma.rolePermission.findFirst({ where: { roleId: user.roleId, permission: { key } } }).then((rp) => {
      if (!rp) return res.status(403).json({ message: "Forbidden" });
      next();
    }).catch(() => res.status(500).json({ message: "Error" }));
  };
}