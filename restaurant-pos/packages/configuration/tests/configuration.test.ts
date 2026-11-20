import { describe, expect, it } from "vitest";
import { APPEARANCE_MODES, DEFAULT_APPEARANCE, DEFAULT_LOCALE, LOCALES } from "../src/index";

describe("configuration contract", () => {
  it("exposes exactly three appearance modes", () => {
    expect(APPEARANCE_MODES).toEqual(["light", "dark", "system"]);
    expect(DEFAULT_APPEARANCE).toBe("system");
  });

  it("exposes exactly the supported locales", () => {
    expect(LOCALES).toEqual(["en", "ta"]);
    expect(DEFAULT_LOCALE).toBe("en");
  });
});
