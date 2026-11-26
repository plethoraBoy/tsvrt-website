import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const mobileRoot = fileURLToPath(new URL("../", import.meta.url));
const read = (relative: string) => fs.readFileSync(path.join(mobileRoot, relative), "utf8");

const LIST_SCREENS = [
  ["POS (menu grid, search sheet, cart lines, table picker)", "src/app/(app)/pos.tsx", 4],
  ["menu", "src/app/(app)/menu.tsx", 1],
  ["kitchen", "src/app/(app)/kitchen.tsx", 1],
  ["inventory", "src/app/(app)/inventory.tsx", 2],
  ["tables", "src/app/(app)/tables.tsx", 1],
  ["staff", "src/app/(app)/staff.tsx", 1],
  ["customers", "src/app/(app)/customers.tsx", 1],
  ["notifications", "src/app/(app)/notifications.tsx", 1],
] as const;

describe("mobile long lists use FlatList", () => {
  for (const [name, file, minimumLists] of LIST_SCREENS) {
    it(`${name} renders virtualized rows with stable keys`, () => {
      const source = read(file);
      expect((source.match(/<FlatList/g) ?? []).length).toBeGreaterThanOrEqual(minimumLists);
      expect(source).toContain("keyExtractor=");
      expect(source).toContain("initialNumToRender=");
      expect(source).toContain("windowSize=");
      expect(source).toContain("renderItem=");
      expect(source).toMatch(/const render\w+ = useCallback<ListRenderItem|const render\w+ = useCallback/);
      expect(source).toContain("memo(function");
    });
  }

  it("POS no longer maps menu, search, cart lines or tables into views", () => {
    const source = read("src/app/(app)/pos.tsx");
    expect(source).not.toContain("visibleItems.map((item) => (");
    expect(source).not.toContain("cart.lines.map((line) => (");
    expect(source).not.toContain("tables.map((table) => (");
  });

  it("list rows are memoized components with stable callbacks", () => {
    for (const [, file] of LIST_SCREENS) {
      const source = read(file);
      expect(source).toMatch(/const \w+ = memo\(function/);
    }
  });

  it("screen-level arrays are memoized instead of rebuilt each render", () => {
    const pos = read("src/app/(app)/pos.tsx");
    expect(pos).toContain("const categoryOptions = useMemo(");
    expect(pos).toContain("const customerOptions = useMemo(");
    expect(pos).toContain("const tables = useMemo(");
    expect(pos).toContain("const cartFooter = useMemo(");
  });
});
