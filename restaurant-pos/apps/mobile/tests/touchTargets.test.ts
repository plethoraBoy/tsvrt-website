import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const mobileRoot = fileURLToPath(new URL("../", import.meta.url));
const read = (relative: string) => fs.readFileSync(path.join(mobileRoot, relative), "utf8");

describe("mobile touch targets", () => {
  it("uses at least 44x44 stepper buttons and keeps hitSlop", () => {
    const kit = read("src/components/kit.tsx");
    expect(kit).toContain("export const STEPPER_TOUCH_TARGET = 44;");
    expect(kit).toContain("const buttonSize = STEPPER_TOUCH_TARGET;");
    expect(kit).toContain("hitSlop={12}");
    expect(kit).toContain("width: buttonSize");
    expect(kit).toContain("height: buttonSize");
  });

  it("keypad keys are at least 48x48", () => {
    const keypad = read("src/components/NumericKeypad.tsx");
    expect(keypad).toContain("minWidth: 48");
    expect(keypad).toContain("minHeight: 48");
    expect(keypad).toContain("hitSlop={4}");
  });

  it("bottom sheet applies bottom safe area and keyboard offset", () => {
    const kit = read("src/components/kit.tsx");
    expect(kit).toContain('edges={["bottom"]}');
    expect(kit).toContain('keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}');
  });

  it("default Screen applies top and bottom insets", () => {
    const ui = read("src/components/ui.tsx");
    expect(ui).toContain('safeAreaEdges = ["top", "bottom"]');
  });

  it("enables Hermes for Android and iOS", () => {
    const app = JSON.parse(read("app.json")) as {
      expo: { plugins: Array<string | [string, Record<string, { enableHermes?: boolean }>]> };
    };
    const plugin = app.expo.plugins.find((entry) => Array.isArray(entry) && entry[0] === "expo-build-properties");
    expect(plugin).toBeDefined();
    const config = (plugin as [string, Record<string, { enableHermes?: boolean }>])[1];
    expect(config.android.enableHermes).toBe(true);
    expect(config.ios.enableHermes).toBe(true);
  });

  it("uses Android resizeMethod and prefetches thumbnails", () => {
    const kit = read("src/components/kit.tsx");
    expect(kit).toContain('resizeMethod="resize"');
    expect(kit).toContain("Image.prefetch(uri)");
    const pos = read("src/app/(app)/pos.tsx");
    expect(pos).toContain("prefetchThumbnails(");
    expect(pos).toContain("<ThumbnailImage");
  });

  it("shares the Tailwind preset from configuration", () => {
    const tailwind = read("tailwind.config.js");
    expect(tailwind).toContain('require("@restaurant-pos/configuration/tailwind-preset")');
    expect(tailwind).toContain('require("nativewind/preset")');
  });
});
