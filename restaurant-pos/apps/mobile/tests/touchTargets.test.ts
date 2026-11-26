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

  it("new design-system keypad keys are at least 56x56", () => {
    const keypad = read("src/components/design-system/NumericKeypad.tsx");
    expect(keypad).toContain("min-h-14 min-w-14");
    expect(keypad).toContain("haptic=\"selection\"");
    expect(keypad).toContain("accessibilityRole=\"button\"");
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

  it("new ProductCard uses Android image resizing and graceful fallback", () => {
    const card = read("src/components/design-system/ProductCard.tsx");
    expect(card).toContain('resizeMethod="resize"');
    expect(card).toContain("imageFailed");
    expect(card).toContain("placeholder");
  });

  it("shares the Tailwind preset from configuration", () => {
    const tailwind = read("tailwind.config.js");
    expect(tailwind).toContain('require("../../packages/configuration/src/tailwind-preset.ts")');
    expect(tailwind).toContain('require("nativewind/preset")');
  });
});
