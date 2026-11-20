import { Inject, Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

export interface AuditContext {
  userId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class AuditService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async record(
    action: string,
    entity: string,
    entityId: string | null,
    details: unknown,
    context: AuditContext = {},
    changes?: { before?: unknown; after?: unknown }
  ): Promise<void> {
    const data: Prisma.AuditLogUncheckedCreateInput = {
      userId: context.userId ?? null,
      action,
      entity,
      entityId,
      details: details === undefined ? null : JSON.stringify(details, decimalSafeReplacer),
      before: changes?.before === undefined ? null : JSON.stringify(changes.before, decimalSafeReplacer),
      after: changes?.after === undefined ? null : JSON.stringify(changes.after, decimalSafeReplacer),
      ip: context.ip ?? null,
      userAgent: context.userAgent ?? null,
    };
    await this.prisma.auditLog.create({ data });
  }
}

function decimalSafeReplacer(_key: string, value: unknown): unknown {
  if (value && typeof value === "object") {
    const candidate = value as { toFixed?: unknown; toString?: unknown };
    if (typeof candidate.toFixed === "function" && typeof candidate.toString === "function") {
      return Number(String(candidate.toString()));
    }
  }
  return value;
}
