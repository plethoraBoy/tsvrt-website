import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

describe("Health", () => {
  it("GET /health", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});

describe("Auth", () => {
  it("login with admin", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "admin@pos.com", password: "password123" });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
  });
  it("rejects bad password", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "admin@pos.com", password: "wrong" });
    expect(res.status).toBe(401);
  });
});

describe("Express refund idempotency", () => {
  it("replays the same HTTP refund without creating another record", async () => {
    const login = await request(app).post("/api/auth/login").send({ email: "admin@pos.com", password: "password123" });
    const token = login.body.accessToken as string;
    const branches = await request(app).get("/api/branches").set("Authorization", `Bearer ${token}`);
    const menu = await request(app).get("/api/menu-items").set("Authorization", `Bearer ${token}`);
    const order = await request(app)
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({ branchId: branches.body[0].id, type: "COUNTER", items: [{ menuItemId: menu.body[0].id, quantity: 1 }] });
    expect(order.status).toBe(201);

    const payload = { orderId: order.body.id, amount: String(order.body.total), reason: "Express idempotent refund" };
    const first = await request(app)
      .post("/api/payments/refund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "express-http-refund-key-1")
      .send(payload);
    const replay = await request(app)
      .post("/api/payments/refund")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "express-http-refund-key-1")
      .send(payload);

    expect(first.status).toBe(201);
    expect(replay.status).toBe(201);
    expect(replay.headers["idempotent-replayed"]).toBe("true");
    expect(replay.body.id).toBe(first.body.id);
    expect(await prisma.refund.count({ where: { orderId: order.body.id } })).toBe(1);
  });
});