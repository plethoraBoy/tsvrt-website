import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  allNavEntries,
  findNavEntryForPath,
  isNavItemActive,
  matchesNavSearch,
  mobilePrimaryNavIds,
  navigationSections,
  navTarget,
} from "@/config/navigation";

// Vitest runs with apps/web as its working directory.
const localeFile = (locale: string) =>
  resolve(process.cwd(), "..", "..", "packages", "shared", "src", "locales", `${locale}.json`);

const en = JSON.parse(readFileSync(localeFile("en"), "utf8")) as Record<string, unknown>;
const ta = JSON.parse(readFileSync(localeFile("ta"), "utf8")) as Record<string, unknown>;

function lookup(catalog: Record<string, unknown>, key: string): unknown {
  return key.split(".").reduce<unknown>((value, part) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[part];
  }, catalog);
}

// Mirrors the 30 App Router pages under apps/web/src/app/[locale]/(app).
const implementedRoutes = new Set([
  "/",
  "/admin",
  "/admin/mobile",
  "/admin/backend",
  "/analytics",
  "/audit",
  "/branches",
  "/business-settings",
  "/customers",
  "/discounts",
  "/drafts",
  "/inventory",
  "/invoices",
  "/kitchen",
  "/loyalty",
  "/menu",
  "/orders",
  "/pos",
  "/purchase-orders",
  "/recipes",
  "/refunds",
  "/reports",
  "/reservations",
  "/settings",
  "/shifts",
  "/staff",
  "/stations",
  "/tables",
  "/taxes",
  "/theme-builder",
  "/theme-designer",
  "/waste",
]);

describe("central navigation configuration", () => {
  const entries = allNavEntries();

  it("uses unique stable ids and translated labels", () => {
    const expectedGroupIds = [
      "overview",
      "service",
      "operations",
      "kitchen",
      "inventory",
      "customers",
      "workforce",
      "finance",
      "reports",
      "business",
      "system",
    ];
    expect(navigationSections.map((section) => section.id)).toEqual(expectedGroupIds);
    expect(navigationSections.map((section) => lookup(en, section.labelKey))).toEqual([
      "OVERVIEW",
      "SERVICE & SALES",
      "RESTAURANT OPERATIONS",
      "KITCHEN & MENU",
      "INVENTORY & PROCUREMENT",
      "CUSTOMERS & MARKETING",
      "PEOPLE & WORKFORCE",
      "FINANCE & ACCOUNTING",
      "REPORTS & ANALYTICS",
      "BUSINESS MANAGEMENT",
      "SYSTEM & ADMINISTRATION",
    ]);

    const ids = entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);

    const labels = entries.map((entry) => entry.labelKey);
    expect(new Set(labels).size).toBe(labels.length);

    for (const entry of entries) {
      expect(typeof lookup(en, entry.labelKey), `en:${entry.labelKey}`).toBe("string");
      expect(typeof lookup(ta, entry.labelKey), `ta:${entry.labelKey}`).toBe("string");
    }
    for (const section of navigationSections) {
      expect(typeof lookup(en, section.labelKey), `en:${section.labelKey}`).toBe("string");
      expect(typeof lookup(ta, section.labelKey), `ta:${section.labelKey}`).toBe("string");
    }
  });

  it("maps every destination to an implemented route and a valid hash", () => {
    const validHashes = new Set([
      "PENDING",
      "PREPARING",
      "suppliers",
      "purchaseOrders",
      "stock",
      "batches",
      "summary",
    ]);
    for (const entry of entries) {
      if (!entry.to) continue;
      const target = navTarget(entry.to);
      expect(implementedRoutes.has(target.path), target.path).toBe(true);
      if (target.hash) expect(validHashes.has(target.hash), target.hash).toBe(true);
    }
  });

  it("keeps receiving and purchase-order management distinct", () => {
    const receiving = entries.find((entry) => entry.id === "purchaseOrders");
    const management = entries.find((entry) => entry.id === "purchaseOrderManagement");
    expect(receiving?.to).toBe("/inventory#purchaseOrders");
    expect(management?.to).toBe("/purchase-orders");
    expect(receiving?.labelKey).not.toBe(management?.labelKey);
  });

  it("matches only the correct hash target", () => {
    const pending = entries.find((entry) => entry.id === "pendingOrders");
    const orders = entries.find((entry) => entry.id === "orders");
    expect(pending && isNavItemActive(pending, "/orders", "PENDING")).toBe(true);
    expect(pending && isNavItemActive(pending, "/orders", "")).toBe(false);
    expect(orders && isNavItemActive(orders, "/orders", "")).toBe(true);
    expect(orders && isNavItemActive(orders, "/orders", "PENDING")).toBe(false);
  });

  it("resolves a route to its guarded permission", () => {
    expect(findNavEntryForPath("/pos")?.permission).toBe("orders.view");
    expect(findNavEntryForPath("/reservations")?.permission).toBe("tables.view");
    expect(findNavEntryForPath("/discounts")?.permission).toBe("settings.manage");
    expect(findNavEntryForPath("/taxes")?.permission).toBe("settings.manage");
    expect(findNavEntryForPath("/theme-designer")?.permission).toBe("settings.manage");
    expect(findNavEntryForPath("/theme-builder")?.permission).toBe("settings.manage");
    expect(findNavEntryForPath("/admin/backend")?.permission).toBe("superadmin");
    expect(findNavEntryForPath("/some/custom/path")).toBeUndefined();
  });

  it("searches translated labels, sections and keywords", () => {
    const gst = entries.find((entry) => entry.id === "taxes");
    expect(gst && matchesNavSearch(gst, "Taxes / GST", "FINANCE & ACCOUNTING", "gst")).toBe(true);
    expect(gst && matchesNavSearch(gst, "Taxes / GST", "FINANCE & ACCOUNTING", "invoices")).toBe(false);
  });

  it("pins reachable primary actions for mobile", () => {
    for (const id of mobilePrimaryNavIds) {
      expect(entries.some((entry) => entry.id === id && !entry.action)).toBe(true);
    }
  });
});
