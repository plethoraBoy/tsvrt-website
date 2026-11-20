import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createNestApp } from "../src/nest/main.js";
import { PrismaService } from "../src/nest/prisma/prisma.service.js";

describe("Nest API", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createNestApp();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("serves Swagger UI at /docs", async () => {
    const res = await request(app.getHttpServer()).get("/docs");
    expect(res.status).toBe(200);
  });

  it("authenticates and exposes protected routes", async () => {
    const login = await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "admin@pos.com", password: "password123" });
    expect(login.status).toBe(200);
    expect(login.body.accessToken).toBeTruthy();

    const me = await request(app.getHttpServer())
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${login.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe("admin@pos.com");
  });

  it("rejects unauthenticated access", async () => {
    const res = await request(app.getHttpServer()).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("forwards Idempotency-Key on refunds so retries do not double-refund", async () => {
    const prisma = app.get(PrismaService);
    const login = await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "admin@pos.com", password: "password123" });
    const token = login.body.accessToken as string;

    const branch = await request(app.getHttpServer()).get("/api/branches").set("Authorization", `Bearer ${token}`);
    const menu = await request(app.getHttpServer()).get("/api/menu-items").set("Authorization", `Bearer ${token}`);
    const order = await request(app.getHttpServer())
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "nest-http-refund-order")
      .send({ branchId: branch.body[0].id, type: "COUNTER", items: [{ menuItemId: menu.body[0].id, quantity: 1 }] });
    expect(order.status).toBe(201);

    const payload = { orderId: order.body.id, amount: String(order.body.total), reason: "HTTP idempotent refund" };
    const first = await request(app.getHttpServer())
      .post("/api/payments/refund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "nest-http-refund-key-1")
      .send(payload);
    const replay = await request(app.getHttpServer())
      .post("/api/payments/refund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "nest-http-refund-key-1")
      .send(payload);

    expect(first.status).toBe(201);
    expect(replay.status).toBe(201);
    expect(replay.body.id).toBe(first.body.id);
    expect(await prisma.refund.count({ where: { orderId: order.body.id } })).toBe(1);
  });
});
