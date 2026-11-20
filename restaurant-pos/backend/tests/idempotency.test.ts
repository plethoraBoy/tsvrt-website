import "reflect-metadata";
import { BadRequestException } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { Test, type TestingModule } from "@nestjs/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CommonModule } from "../src/nest/common/common.module.js";
import { IdempotencyService } from "../src/nest/common/idempotency.service.js";
import { PrismaModule } from "../src/nest/prisma/prisma.module.js";

describe("IdempotencyService", () => {
  let moduleRef: TestingModule;
  let idempotency: IdempotencyService;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, CommonModule],
    }).compile();
    idempotency = moduleRef.get(IdempotencyService);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it("replays the original response without re-running the handler", async () => {
    let calls = 0;
    const payload = { amount: 100, orderId: "order-1" };
    const first = await idempotency.run("tests.replay", "key-1", payload, async () => {
      calls += 1;
      return { id: "payment-1", amount: 100 };
    });
    const second = await idempotency.run("tests.replay", "key-1", payload, async () => {
      calls += 1;
      return { id: "payment-1", amount: 100 };
    });

    expect(first.replayed).toBe(false);
    expect(second.replayed).toBe(true);
    expect(second.value).toEqual(first.value);
    expect(calls).toBe(1);
  });

  it("rejects reuse of a key with a different payload", async () => {
    await idempotency.run("tests.conflict", "key-2", { amount: 100 }, async () => ({ id: "payment-2" }));
    await expect(
      idempotency.run("tests.conflict", "key-2", { amount: 200 }, async () => ({ id: "payment-3" }))
    ).rejects.toThrow(BadRequestException);
  });
});
