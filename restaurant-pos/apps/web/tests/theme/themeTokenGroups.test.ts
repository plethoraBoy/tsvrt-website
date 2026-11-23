import { act } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  COMPONENTS,
  THEME_COMPONENT_GROUPS,
  componentCssVars,
  getComponentGroup,
  getGroupCssVariables,
} from "@/lib/theme/componentRegistry";
import {
  DEFAULT_THEME_BUILDER_CONFIG,
  applyThemeBuilder,
  getThemePreviewVariables,
  useThemeBuilderStore,
} from "@/store/themeBuilderStore";

beforeEach(() => {
  localStorage.clear();
  act(() => {
    useThemeBuilderStore.setState({ previewConfig: null, previewLibrary: null });
    useThemeBuilderStore.getState().reset();
  });
  document.documentElement.style.cssText = "";
  delete document.documentElement.dataset.toastPosition;
  delete document.documentElement.dataset.builderAppearance;
});

describe("theme token groups", () => {
  it("maps every shared preview component type to exactly one designer group", () => {
    const componentIds = new Set(COMPONENTS.map((component) => component.id));
    const groupedIds = new Set<string>();

    expect(THEME_COMPONENT_GROUPS.length).toBeGreaterThan(0);
    for (const group of THEME_COMPONENT_GROUPS) {
      expect(group.components.length).toBeGreaterThan(0);
      expect(getGroupCssVariables(group.id).length).toBeGreaterThan(0);

      for (const componentId of group.components) {
        expect(componentIds.has(componentId)).toBe(true);
        expect(groupedIds.has(componentId)).toBe(false);
        expect(getComponentGroup(componentId)).toBe(group.id);
        expect(componentCssVars(componentId).length).toBeGreaterThan(0);
        groupedIds.add(componentId);
      }
    }

    expect([...groupedIds].sort()).toEqual([...componentIds].sort());
  });

  it("keeps group variables scoped to the edited component and mode", () => {
    const before = getThemePreviewVariables(useThemeBuilderStore.getState().config, "dark");

    act(() => {
      useThemeBuilderStore
        .getState()
        .setComponentProperty("toast", "successBackground", "dark", "#112233");
    });

    const after = getThemePreviewVariables(useThemeBuilderStore.getState().config, "dark");
    const toastVariables = new Set(getGroupCssVariables("feedback"));

    expect(after["--toast-success-bg"]).toBe("#112233");
    expect(after["--button-primary-bg"]).toBe(before["--button-primary-bg"]);
    for (const [key, value] of Object.entries(before)) {
      if (toastVariables.has(key)) continue;
      expect(after[key]).toBe(value);
    }

    act(() => applyThemeBuilder(useThemeBuilderStore.getState().config, "dark"));
    expect(document.documentElement.style.getPropertyValue("--toast-success-bg")).toBe("#112233");
  });

  it("propagates global token changes into consumed CSS variables", () => {
    act(() => {
      useThemeBuilderStore.getState().update((current) => ({
        ...current,
        buttonRadius: 18,
        cardRadius: 22,
        typography: { ...current.typography, h1: 42 },
        tables: { ...current.tables, radius: 14 },
        badges: { ...current.badges, toastAnimation: "fade" },
      }));
    });

    const config = useThemeBuilderStore.getState().config;
    expect(config.buttonRadius).toBe(18);
    expect(config.cardRadius).toBe(22);

    act(() => applyThemeBuilder(config, "light"));

    const style = document.documentElement.style;
    expect(style.getPropertyValue("--theme-button-radius")).toBe("18px");
    expect(style.getPropertyValue("--theme-card-radius")).toBe("22px");
    expect(style.getPropertyValue("--theme-font-size-h1")).toBe("42px");
    expect(style.getPropertyValue("--font-size-caption")).toContain("--theme-font-size-small");
    expect(style.getPropertyValue("--theme-table-radius")).toBe("14px");
    expect(style.getPropertyValue("--table-radius")).toContain("--theme-table-radius");
    expect(style.getPropertyValue("--dropdown-background")).toContain("--theme-dropdown-bg");
    expect(style.getPropertyValue("--toast-animation")).toContain("--theme-toast-animation");
    expect(style.getPropertyValue("--theme-toast-animation")).toBe("studioFadeIn");
    expect(style.getPropertyValue("--theme-button-success-text")).toBe("var(--toast-success-text)");
  });

  it("does not emit dead variables that no shared component consumes", () => {
    act(() => applyThemeBuilder(DEFAULT_THEME_BUILDER_CONFIG, "light"));

    const style = document.documentElement.style;
    for (const deadKey of [
      "--theme-animation-intensity",
      "--theme-dashboard-columns",
      "--theme-icon-radius",
      "--theme-section-width",
      "--theme-surface-elevation",
      "--theme-vertical-rhythm",
    ]) {
      expect(style.getPropertyValue(deadKey)).toBe(deadKey === "--theme-dropdown-bg" ? style.getPropertyValue(deadKey) : "");
    }
  });
});
