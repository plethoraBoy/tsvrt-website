import { BadRequestException, ConflictException, Inject, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { RedisService } from "./redis.service";

export interface IdempotentResult<T> {
  value: T;
  replayed: boolean;
}

@Injectable()
export class IdempotencyService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(RedisService) private readonly redis: RedisService
  ) {}

  static hash(payload: unknown): string {
    const { createHash } = require("crypto") as typeof import("crypto");
    return createHash("sha256").update(IdempotencyService.stringify(payload)).digest("hex");
  }

  private static stringify(value: unknown): string {
    if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
    if (Array.isArray(value)) return `[${value.map((entry) => IdempotencyService.stringify(entry)).join(",")}]`;
    return `{${Object.keys(value as object)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${IdempotencyService.stringify((value as Record<string, unknown>)[key])}`)
      .join(",")}}`;
  }

  async run<T>(scope: string, key: string | undefined, payload: unknown, handler: () => Promise<T>): Promise<IdempotentResult<T>> {
    if (!key) return { value: await handler(), replayed: false };
    const requestHash = IdempotencyService.hash(payload);
    const where = { scope_key: { scope, key } };

    const cached = await this.redis.get(`idem:${scope}:${key}`);
    if (cached) {
      const parsed = JSON.parse(cached) as { requestHash: string; response: string };
      if (parsed.requestHash !== requestHash) throw new BadRequestException("Idempotency-Key was reused with a different payload");
      return { value: JSON.parse(parsed.response) as T, replayed: true };
    }

    const existing = await this.prisma.idempotencyKey.findUnique({ where });
    if (existing) {
      if (existing.requestHash !== requestHash) throw new BadRequestException("Idempotency-Key was reused with a different payload");
      if (existing.status === "COMPLETED" && existing.response) {
        return { value: JSON.parse(existing.response) as T, replayed: true };
      }
      throw new ConflictException("Idempotency-Key request is still in progress");
    }

    try {
      await this.prisma.idempotencyKey.create({
        data: { scope, key, requestHash, status: "PENDING" },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("Idempotency-Key request is still in progress");
      }
      throw error;
    }

    try {
      const value = await handler();
      const response = JSON.stringify(value, decimalSafeReplacer);
      await this.prisma.idempotencyKey.update({ where, data: { status: "COMPLETED", response, resourceId: extractId(value) } });
      await this.redis.set(`idem:${scope}:${key}`, JSON.stringify({ requestHash, response }), 86400);
      return { value, replayed: false };
    } catch (error) {
      await this.prisma.idempotencyKey.deleteMany({ where: { scope, key } });
      throw error;
    }
  }
}

function extractId(value: unknown): string | null {
  if (value && typeof value === "object" && "id" in value) return String((value as { id: unknown }).id);
  return null;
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
