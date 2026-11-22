import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeBuilder from "@/components/settings/ThemeBuilder";
import { CONTRAST_PAIRS, calculateContrastRatio } from "@/lib/theme/color";
import {
  DEFAULT_THEME_BUILDER_CONFIG,
  DEFAULT_THEME_LIBRARY,
  THEME_BUILDER_LIBRARY_STORAGE_KEY,
  THEME_BUILDER_STORAGE_KEY,
  applyThemeBuilder,
  safeInternalHref,
  sanitizeThemeBuilderConfig,
  useThemeBuilderStore,
  type ThemeColors,
  type ThemeMode,
} from "@/store/themeBuilderStore";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "en",
}));

const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;

beforeEach(() => {
  localStorage.clear();
  act(() => {
    useThemeBuilderStore.setState({
      hydrated: false,
      autoSave: true,
      dirty: false,
      past: [],
      future: [],
      previewConfig: null,
      library: {
        ...DEFAULT_THEME_LIBRARY,
        themes: [],
        recentIds: [],
      },
    });
    useThemeBuilderStore.getState().reset();
  });
});

afterEach(() => {
  cleanup();
});

afterAll(() => {
  URL.createObjectURL = originalCreateObjectURL;
  URL.revokeObjectURL = originalRevokeObjectURL;
});

function failingColors(mode: ThemeMode): ThemeColors {
  const colors: Record<string, string> = {
    ...DEFAULT_THEME_BUILDER_CONFIG.colors[mode],
  };
  CONTRAST_PAIRS.forEach((pair) => {
    colors[pair.bg] = "#ffffff";
  });
  colors.foreground = "#777777";
  colors.textSecondary = "#777777";
  return colors as ThemeColors;
}

describe("theme builder", () => {
  it("renders builder section labels from the bilingual label dictionary", () => {
    render(<ThemeBuilder />);

    expect(screen.queryByText("themeBuilder.presets.title")).toBeNull();
    expect(screen.getByRole("tab", { name: "General" })).not.toBeNull();
    expect(screen.queryByRole("tab", { name: "Theme presets" })).toBeNull();
  });

  it("keeps a newly added section so it can be edited", () => {
    const { container } = render(<ThemeBuilder />);

    fireEvent.click(screen.getByRole("tab", { name: "Advanced" }));
    fireEvent.click(screen.getByRole("button", { name: "Custom sections" }));
    fireEvent.click(screen.getByRole("button", { name: "themeBuilder.sections.add" }));

    expect(container.querySelector("textarea")).not.toBeNull();

    const stored = JSON.parse(localStorage.getItem(THEME_BUILDER_STORAGE_KEY) ?? "{}");
    expect(stored.sections).toHaveLength(1);
    expect(stored.sections[0].title).toBe("themeBuilder.sections.newTitle");
  });

  it("only accepts internal section links", () => {
    expect(safeInternalHref("/orders")).toBe("/orders");
    expect(safeInternalHref("/en/pos?table=1")).toBe("/en/pos?table=1");
    expect(safeInternalHref("https://example.com")).toBeNull();
    expect(safeInternalHref("//example.com")).toBeNull();
    expect(safeInternalHref("javascript:alert(1)")).toBeNull();
    expect(safeInternalHref("  ")).toBeNull();
  });

  it("applies custom left navigation colors to design tokens", () => {
    act(() =>
      useThemeBuilderStore.getState().update((current) => ({
        ...current,
        colors: {
          ...current.colors,
          light: {
            ...current.colors.light,
            sidebar: "#123456",
            sidebarForeground: "#abcdef",
            sidebarActive: "#234567",
            sidebarIcon: "#fedcba",
            sidebarIndicator: "#0f0f0f",
          },
        },
      }))
    );

    applyThemeBuilder(useThemeBuilderStore.getState().config, "light");

    const style = document.documentElement.style;
    expect(style.getPropertyValue("--sidebar")).toBe("#123456");
    expect(style.getPropertyValue("--sidebar-foreground")).toBe("#abcdef");
    expect(style.getPropertyValue("--sidebar-active")).toBe("#234567");
    expect(style.getPropertyValue("--theme-sidebar-icon-color")).toBe("#fedcba");
    expect(style.getPropertyValue("--theme-sidebar-indicator-color")).toBe("#0f0f0f");
  });

  it("applies component, typography, table and layout tokens globally", () => {
    act(() =>
      useThemeBuilderStore.getState().update((current) => ({
        ...current,
        layout: { ...current.layout, dashboardColumns: 6, pagePadding: 32, scrollbarStyle: "thin" },
        typography: { ...current.typography, h2: 30, linkUnderline: true },
        tables: { ...current.tables, cellPadding: 18, shadow: false },
        colors: {
          ...current.colors,
          light: { ...current.colors.light, primary: "#ff0000", buttonPrimary: "#ff0000", inputBackground: "#fffefd" },
        },
      }))
    );

    applyThemeBuilder(useThemeBuilderStore.getState().config, "light");

    const root = document.documentElement;
    expect(root.style.getPropertyValue("--primary")).toBe("#ff0000");
    expect(root.style.getPropertyValue("--theme-button-primary")).toBe("#ff0000");
    expect(root.style.getPropertyValue("--theme-input-bg")).toBe("#fffefd");
    expect(root.style.getPropertyValue("--theme-table-cell-padding")).toBe("18px");
    expect(root.style.getPropertyValue("--theme-table-shadow")).toBe("none");
    expect(root.style.getPropertyValue("--theme-font-size-h2")).toBe("30px");
    expect(root.style.getPropertyValue("--theme-link-decoration")).toBe("underline");
    expect(root.style.getPropertyValue("--theme-dashboard-columns")).toBe("6");
    expect(root.style.getPropertyValue("--theme-page-padding")).toBe("32px");
    expect(root.dataset.scrollbarStyle).toBe("thin");
  });

  it("honours the explicit light and dark appearance control", () => {
    act(() =>
      useThemeBuilderStore
        .getState()
        .update((current) => ({ ...current, appearance: "dark" }))
    );

    applyThemeBuilder(useThemeBuilderStore.getState().config, "light");

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.dataset.builderAppearance).toBe("dark");
  });

  it("sanitizes invalid colors, clamps opacity and preserves fractional values", () => {
    const sanitized = sanitizeThemeBuilderConfig({
      cardOpacity: 250,
      cardRadius: 15.5,
      colors: { light: { background: "javascript:alert(1)", primary: "#00ff00" } },
      layout: { pagePadding: -40, dashboardColumns: 99, hoverAnimation: "lift" },
    });

    expect(sanitized.cardOpacity).toBe(100);
    expect(sanitized.cardRadius).toBe(15.5);
    expect(sanitized.colors.light.background).toMatch(/^#[0-9a-f]{6}$/);
    expect(sanitized.colors.light.primary).toBe("#00ff00");
    expect(sanitized.layout.pagePadding).toBe(0);
    expect(sanitized.layout.dashboardColumns).toBe(6);
    expect(sanitized.layout.hoverAnimation).toBe("lift");
  });

  it("repairs contrast in both modes from the builder UI", () => {
    act(() =>
      useThemeBuilderStore.getState().update((current) => ({
        ...current,
        colors: {
          light: failingColors("light"),
          dark: failingColors("dark")
        }
      }))
    );

    render(<ThemeBuilder />);
    fireEvent.click(screen.getByRole("tab", { name: "Contrast & accessibility" }));
    fireEvent.click(screen.getByRole("button", { name: "Fix contrast globally" }));

    const colors = useThemeBuilderStore.getState().config.colors;
    for (const mode of ["light", "dark"] as ThemeMode[]) {
      expect(calculateContrastRatio(colors[mode].foreground, colors[mode].card)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("supports undo, redo and resetting an individual field", () => {
    const initialRadius = useThemeBuilderStore.getState().config.cardRadius;

    act(() =>
      useThemeBuilderStore
        .getState()
        .update((current) => ({ ...current, cardRadius: 24 }))
    );
    expect(useThemeBuilderStore.getState().config.cardRadius).toBe(24);

    act(() => useThemeBuilderStore.getState().undo());
    expect(useThemeBuilderStore.getState().config.cardRadius).toBe(initialRadius);

    act(() => useThemeBuilderStore.getState().redo());
    expect(useThemeBuilderStore.getState().config.cardRadius).toBe(24);

    act(() => useThemeBuilderStore.getState().resetField("cardRadius"));
    expect(useThemeBuilderStore.getState().config.cardRadius).toBe(
      DEFAULT_THEME_BUILDER_CONFIG.cardRadius
    );
  });

  it("persists the expanded config and library and rehydrates it", () => {
    act(() =>
      useThemeBuilderStore
        .getState()
        .update((current) => ({ ...current, themeName: "Persisted theme" }))
    );
    act(() => useThemeBuilderStore.getState().saveTheme("Client theme"));

    const stored = JSON.parse(localStorage.getItem(THEME_BUILDER_STORAGE_KEY) ?? "{}");
    const library = JSON.parse(localStorage.getItem(THEME_BUILDER_LIBRARY_STORAGE_KEY) ?? "{}");
    expect(stored.themeName).toBe("Persisted theme");
    expect(library.themes[0].name).toBe("Client theme");

    act(() => useThemeBuilderStore.setState({ hydrated: false }));
    act(() => useThemeBuilderStore.getState().hydrate());
    expect(useThemeBuilderStore.getState().config.themeName).toBe("Persisted theme");
    expect(useThemeBuilderStore.getState().library.themes[0].name).toBe("Client theme");
  });

  it("manages saved themes, favorites and comparison data", () => {
    let id = "";
    act(() => {
      id = useThemeBuilderStore.getState().saveTheme("Original") ?? "";
    });
    expect(id).not.toBe("");

    act(() => useThemeBuilderStore.getState().duplicateTheme(id));
    expect(useThemeBuilderStore.getState().library.themes).toHaveLength(2);

    const copyId = useThemeBuilderStore.getState().library.themes[0].id;
    act(() => useThemeBuilderStore.getState().renameTheme(copyId, "Renamed"));
    expect(useThemeBuilderStore.getState().library.themes[0].name).toBe("Renamed");

    act(() => useThemeBuilderStore.getState().toggleFavorite(copyId));
    expect(useThemeBuilderStore.getState().library.themes[0].favorite).toBe(true);

    act(() => useThemeBuilderStore.getState().deleteTheme(copyId));
    expect(useThemeBuilderStore.getState().library.themes).toHaveLength(1);
  });

  it("exports JSON and previews imported JSON before applying it", () => {
    act(() =>
      useThemeBuilderStore
        .getState()
        .update((current) => ({ ...current, themeName: "Current theme" }))
    );
    const createObjectURL = vi.fn(() => "blob:theme");
    const revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);

    act(() =>
      useThemeBuilderStore
        .getState()
        .update((current) => ({ ...current, themeName: "Export me" }))
    );

    render(<ThemeBuilder />);
    fireEvent.click(screen.getByRole("button", { name: "Export theme" }));

    expect(createObjectURL).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalled();
    expect(anchorClick).toHaveBeenCalled();

    const exported = useThemeBuilderStore.getState().exportConfig();
    act(() =>
      useThemeBuilderStore
        .getState()
        .update((current) => ({ ...current, themeName: "Current theme" }))
    );
    fireEvent.click(screen.getByRole("button", { name: "Import theme" }));
    const dialog = screen.getAllByRole("dialog")[0];
    const textarea = dialog.querySelector("textarea");
    expect(textarea).not.toBeNull();
    fireEvent.change(textarea!, { target: { value: exported } });
    fireEvent.click(
      screen.getAllByRole("button", { name: "Import theme" }).at(-1) as HTMLButtonElement
    );

    expect(useThemeBuilderStore.getState().previewConfig?.themeName).toBe("Export me");
    expect(useThemeBuilderStore.getState().config.themeName).toBe("Current theme");

    fireEvent.click(screen.getAllByRole("button", { name: "Apply" })[0]);
    expect(useThemeBuilderStore.getState().config.themeName).toBe("Export me");
    expect(useThemeBuilderStore.getState().previewConfig).toBeNull();
    anchorClick.mockRestore();
  });

  it("rejects invalid import JSON and confirms reset-all", () => {
    const { container } = render(<ThemeBuilder />);

    fireEvent.click(screen.getByRole("button", { name: "Import theme" }));
    const dialog = screen.getAllByRole("dialog")[0];
    const textarea = dialog.querySelector("textarea");
    fireEvent.change(textarea!, { target: { value: "not json" } });
    fireEvent.click(
      screen.getAllByRole("button", { name: "Import theme" }).at(-1) as HTMLButtonElement
    );
    expect(screen.getByText("That file is not a valid theme.")).not.toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "common.actions.cancel" }).at(-1)!);

    act(() =>
      useThemeBuilderStore
        .getState()
        .update((current) => ({ ...current, themeName: "Temporary" }))
    );
    fireEvent.click(screen.getByRole("button", { name: "Reset all" }));
    expect(screen.getByText("Reset all customizations?")).not.toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "Reset all" }).at(-1)!);

    expect(useThemeBuilderStore.getState().config.themeName).toBe(
      DEFAULT_THEME_BUILDER_CONFIG.themeName
    );
    expect(container).toBeTruthy();
  });

  it("accepts RGB and HSL colors from the control input", () => {
    render(<ThemeBuilder />);
    fireEvent.click(screen.getByRole("tab", { name: "Colors" }));

    const input = screen.getByLabelText("Application background HEX, RGB or HSL");
    fireEvent.change(input, { target: { value: "rgb(255, 0, 0)" } });
    fireEvent.blur(input);
    expect(useThemeBuilderStore.getState().config.colors.light.background).toBe("#ff0000");

    fireEvent.change(input, { target: { value: "hsl(120, 100%, 50%)" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(useThemeBuilderStore.getState().config.colors.light.background).toBe("#00ff00");
  });

  it("applies the global radius scale across components and CSS variables", () => {
    act(() => useThemeBuilderStore.getState().applyRadiusScale("lg"));

    const config = useThemeBuilderStore.getState().config;
    expect(config.designTokens.radiusScale).toBe("lg");
    expect(config.cardRadius).toBe(8);
    expect(config.buttonRadius).toBe(8);
    expect(config.inputs.radius).toBe(8);
    expect(config.inputs.selectRadius).toBe(8);
    expect(config.tables.radius).toBe(8);
    expect(config.tables.paginationRadius).toBe(8);
    expect(config.overlays.modalRadius).toBe(8);

    applyThemeBuilder(config, "light");
    expect(document.documentElement.style.getPropertyValue("--radius-sm")).toBe("8px");
    expect(document.documentElement.style.getPropertyValue("--radius-md")).toBe("8px");
    expect(document.documentElement.style.getPropertyValue("--radius-lg")).toBe("8px");
    expect(document.documentElement.style.getPropertyValue("--radius-xl")).toBe("8px");
  });

  it("fixes contrast in both color modes and keeps manual overrides exact", () => {
    act(() =>
      useThemeBuilderStore.getState().update((current) => ({
        ...current,
        colors: {
          light: failingColors("light"),
          dark: failingColors("dark"),
        },
      }))
    );

    act(() => useThemeBuilderStore.getState().fixContrast("all"));

    const fixed = useThemeBuilderStore.getState().config.colors;
    for (const mode of ["light", "dark"] as const) {
      expect(fixed[mode].foreground).not.toBe("#777777");
      expect(calculateContrastRatio(fixed[mode].foreground, fixed[mode].card)).toBeGreaterThanOrEqual(
        4.5
      );
    }

    act(() =>
      useThemeBuilderStore
        .getState()
        .update((current) => ({
          ...current,
          accessibility: { ...current.accessibility, autoContrast: false },
        }))
    );
    act(() => useThemeBuilderStore.getState().setColor("light", "foreground", "#123456"));
    expect(useThemeBuilderStore.getState().config.colors.light.foreground).toBe("#123456");
  });

  it("uses component token colors instead of a separate palette picker", () => {
    render(<ThemeBuilder />);
    fireEvent.click(screen.getByRole("tab", { name: "Colors" }));

    expect(screen.queryByText("section.palette")).toBeNull();
    expect(screen.getByText("themeBuilder.colors.title")).not.toBeNull();
    expect(screen.getByText("Buttons")).not.toBeNull();
  });

  it("shows the live contrast checker and fixes failing pairs from the accessibility tab", () => {
    act(() =>
      useThemeBuilderStore.getState().update((current) => ({
        ...current,
        colors: {
          ...current.colors,
          light: failingColors("light"),
        },
      }))
    );

    render(<ThemeBuilder />);
    fireEvent.click(screen.getByRole("tab", { name: "Contrast & accessibility" }));

    expect(screen.getByText("Live contrast checker")).not.toBeNull();
    expect(screen.getByText("Suggested accessible colors")).not.toBeNull();
    expect(screen.getByText("Component contrast audit")).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Fix contrast globally" }));

    const colors = useThemeBuilderStore.getState().config.colors.light;
    expect(colors.foreground).not.toBe("#777777");
    expect(calculateContrastRatio(colors.foreground, colors.card)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps component-specific editors inside the preview studio", () => {
    render(<ThemeBuilder />);

    expect(screen.queryByRole("tab", { name: "Components" })).toBeNull();
    expect(screen.queryByText("Component token editor")).toBeNull();
    expect(screen.queryByLabelText("Button Radius")).toBeNull();
    expect(screen.queryByLabelText("Input Height")).toBeNull();
    expect(screen.queryByLabelText("Toast Shadow")).toBeNull();
  });

  it("applies and sanitizes the media readability overlay", () => {
    const config = {
      ...DEFAULT_THEME_BUILDER_CONFIG,
      designTokens: {
        ...DEFAULT_THEME_BUILDER_CONFIG.designTokens,
        mediaOverlay: { enabled: true, color: "#123456", opacity: 45 },
      },
    };
    applyThemeBuilder(config, "light");
    expect(document.documentElement.style.getPropertyValue("--theme-media-overlay-color")).toBe(
      "#123456"
    );
    expect(document.documentElement.style.getPropertyValue("--theme-media-overlay-opacity")).toBe(
      "0.45"
    );

    const sanitized = sanitizeThemeBuilderConfig({
      ...config,
      designTokens: {
        ...config.designTokens,
        mediaOverlay: { enabled: false, color: "not-a-color", opacity: 250 },
      },
    });
    expect(sanitized.designTokens.mediaOverlay).toEqual({
      enabled: false,
      color: "#0f172a",
      opacity: 100,
    });
  });

  it("checks gradient and image backgrounds and applies the suggested overlay", () => {
    render(<ThemeBuilder />);
    fireEvent.click(screen.getByRole("tab", { name: "Contrast & accessibility" }));

    expect(screen.getByText("Images and gradients")).not.toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: "Gradient stops or image colors" }), {
      target: { value: "#ffffff, #000000" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Use suggested opacity/ }));

    const overlay = useThemeBuilderStore.getState().config.designTokens.mediaOverlay;
    expect(overlay.enabled).toBe(true);
    expect(overlay.opacity).toBeGreaterThan(0);
  });
});
