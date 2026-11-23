import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { navigationSections } from "@/config/navigation";

const moduleCardIds = [
  "pos",
  "orders",
  "kitchen",
  "tables",
  "menu",
  "inventory",
  "customers",
  "reports",
  "branches",
  "settings",
] as const;

describe("post-login module cards", () => {
  it("uses real permission-gated navigation destinations without dead links", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/app/[locale]/(app)/page.tsx"),
      "utf8",
    );
    const entries = navigationSections.flatMap((section) => section.items);

    for (const id of moduleCardIds) {
      const entry = entries.find((candidate) => candidate.id === id);
      expect(entry, `missing navigation entry for ${id}`).toBeTruthy();
      expect(entry?.to).toMatch(/^\//);
      expect(entry?.to).not.toContain("#");
      expect(entry?.permission).toBeTruthy();
    }

    expect(source).toContain('import { navigationSections');
    expect(source).toContain("can(entry.permission)");
    expect(source).toContain("href={card.href}");
    expect(source).toContain('data-testid={`module-card-${card.id}`}');
    expect(source).not.toContain('href="#"');
  });

  it("keeps the existing analytics comparison content reachable", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/app/[locale]/(app)/page.tsx"),
      "utf8",
    );
    expect(source).toContain("comparisonItems");
    expect(source).toContain("reports.comparison.sales");
    expect(source).toContain("reports.comparison.orders");
    expect(source).toContain("reports.comparison.averageOrder");
  });
});
