import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const mobileRoot = fileURLToPath(new URL("../", import.meta.url));
const read = (relative: string) => fs.readFileSync(path.join(mobileRoot, relative), "utf8");

const LEGACY_LIST_SCREENS = [
  ["menu", "src/app/(app)/menu.tsx", 1],
  ["kitchen", "src/app/(app)/kitchen.tsx", 1],
  ["inventory", "src/app/(app)/inventory.tsx", 2],
  ["tables", "src/app/(app)/tables.tsx", 1],
  ["staff", "src/app/(app)/staff.tsx", 1],
  ["customers", "src/app/(app)/customers.tsx", 1],
  ["notifications", "src/app/(app)/notifications.tsx", 1],
] as const;

describe("mobile long lists use virtualized rows", () => {
  it("new Sell screen uses FlashList with stable memoized rows", () => {
    const source = read("src/app/(app)/pos.tsx");
    expect(source).toContain("<FlashList");
    expect(source).toContain("keyExtractor=");
    expect(source).toContain("numColumns=");
    expect(source).toContain("renderItem=");
    expect(source).toContain("useCallback(");
    expect(source).toContain("memo(function");
  });

  for (const [name, file, minimumLists] of LEGACY_LIST_SCREENS) {
    it(`${name} renders virtualized rows with stable keys`, () => {
      const source = read(file);
      expect((source.match(/<FlatList/g) ?? []).length).toBeGreaterThanOrEqual(minimumLists);
      expect(source).toContain("keyExtractor=");
      expect(source).toContain("initialNumToRender=");
      expect(source).toContain("windowSize=");
      expect(source).toContain("renderItem=");
      expect(source).toContain("memo(function");
    });
  }

  it("new Sell screen does not map products or cart lines into views", () => {
    const source = read("src/app/(app)/pos.tsx");
    expect(source).not.toContain("visibleItems.map((item) => (");
    expect(source).not.toContain("cart.lines.map((line) => (");
  });

  it("new Sell screen memoizes derived arrays", () => {
    const pos = read("src/app/(app)/pos.tsx");
    expect(pos).toContain("const categoryOptions = useMemo(");
    expect(pos).toContain("const visibleProducts = useMemo(");
    expect(pos).toContain("const totals = useMemo(");
  });
});
