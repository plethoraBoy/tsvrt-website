import "reflect-metadata";
import { ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Test, type TestingModule } from "@nestjs/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PERMISSIONS_KEY } from "../src/nest/common/decorators/permissions.decorator.js";
import { PermissionsGuard } from "../src/nest/common/guards/permissions.guard.js";
import { PERMISSIONS } from "../src/nest/common/permissions.js";
import { PrismaModule } from "../src/nest/prisma/prisma.module.js";
import { PrismaService } from "../src/nest/prisma/prisma.service.js";

class TestController {
  handler() {}
}

function contextFor(user: unknown): any {
  return {
    getHandler: () => TestController.prototype.handler,
    getClass: () => TestController,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  };
}

describe("RBAC permissions guard", () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let guard: PermissionsGuard;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({ imports: [PrismaModule] }).compile();
    prisma = moduleRef.get(PrismaService);
    guard = new PermissionsGuard(new Reflector(), prisma);
    Reflect.defineMetadata(PERMISSIONS_KEY, [PERMISSIONS.menu.manage], TestController.prototype.handler);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it("allows admins to manage the menu", async () => {
    const admin = await prisma.user.findUniqueOrThrow({
      where: { email: "admin@pos.com" },
      include: { role: true },
    });
    await expect(guard.canActivate(contextFor(admin))).resolves.toBe(true);
  });

  it("denies cashiers access to menu management", async () => {
    const cashier = await prisma.user.findUniqueOrThrow({
      where: { email: "cashier@pos.com" },
      include: { role: true },
    });
    await expect(guard.canActivate(contextFor(cashier))).rejects.toThrow(ForbiddenException);
  });

  it("allows cashiers to create orders", async () => {
    const cashier = await prisma.user.findUniqueOrThrow({
      where: { email: "cashier@pos.com" },
      include: { role: true },
    });
    Reflect.defineMetadata(PERMISSIONS_KEY, [PERMISSIONS.orders.create], TestController.prototype.handler);
    await expect(guard.canActivate(contextFor(cashier))).resolves.toBe(true);
  });
});
