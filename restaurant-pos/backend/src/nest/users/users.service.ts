import { Inject, Injectable } from "@nestjs/common";
import { hashPassword } from "../../utils/password.js";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";

@Injectable()
export class UsersService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditService) private readonly audit: AuditService
  ) {}

  list(branchId?: string) {
    return this.prisma.user.findMany({
      where: { deletedAt: null, ...(branchId ? { branchId } : {}) },
      include: { role: true, branch: true },
      orderBy: { name: "asc" },
    });
  }

  roles() {
    return this.prisma.role.findMany({ include: { rolePerms: { include: { permission: true } } } });
  }

  async create(data: Record<string, unknown>, actorId?: string) {
    const { password, ...rest } = data;
    const user = await this.prisma.user.create({
      data: { ...(rest as any), passwordHash: await hashPassword(String(password || "password123")) },
      include: { role: true, branch: true },
    });
    await this.audit.record("CREATE", "User", user.id, { email: user.email }, { userId: actorId });
    return user;
  }

  async update(id: string, data: Record<string, unknown>, actorId?: string) {
    const { password, ...rest } = data;
    const payload: Record<string, unknown> = { ...rest };
    if (password) payload.passwordHash = await hashPassword(String(password));
    const user = await this.prisma.user.update({ where: { id }, data: payload as object, include: { role: true, branch: true } });
    await this.audit.record("UPDATE", "User", id, { fields: Object.keys(rest) }, { userId: actorId });
    return user;
  }

  async remove(id: string, actorId?: string) {
    const user = await this.prisma.user.update({ where: { id }, data: { deletedAt: new Date(), active: false } });
    await this.audit.record("DELETE", "User", id, { softDelete: true }, { userId: actorId });
    return user;
  }

  shifts(branchId?: string) {
    return this.prisma.shift.findMany({
      where: branchId ? { branchId } : {},
      include: { user: true },
      orderBy: { startTime: "desc" },
    });
  }

  attendance(userId?: string) {
    return this.prisma.attendance.findMany({
      where: userId ? { userId } : {},
      include: { user: true },
      orderBy: { clockIn: "desc" },
    });
  }
}
