import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeBuilderDrawer from "@/components/layout/ThemeBuilderDrawer";
import { useThemeBuilderStore } from "@/store/themeBuilderStore";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "en",
}));

const builderTabs = [
  "General",
  "Colors",
  "Components",
  "Layout",
  "Typography",
  "Effects",
  "Advanced",
  "Contrast & accessibility",
];

beforeEach(() => {
  localStorage.clear();
  act(() => useThemeBuilderStore.getState().reset());
});

afterEach(() => {
  cleanup();
});

describe("theme builder drawer", () => {
  it("opens from the topbar, exposes every builder tab, and closes again", () => {
    render(<ThemeBuilderDrawer />);

    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "themeBuilder.open" }));

    const dialog = screen.getByRole("dialog");
    expect(dialog.className).toContain("right-0");
    expect(dialog.className).toContain("theme-builder-sheet");
    for (const tab of builderTabs) {
      expect(screen.getByRole("tab", { name: tab })).not.toBeNull();
    }

    fireEvent.click(screen.getAllByRole("button", { name: "common.actions.close" })[0]);

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("can be reopened after closing", () => {
    render(<ThemeBuilderDrawer />);

    fireEvent.click(screen.getByRole("button", { name: "themeBuilder.open" }));
    fireEvent.click(screen.getAllByRole("button", { name: "common.actions.close" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "themeBuilder.open" }));

    expect(screen.getByRole("dialog")).not.toBeNull();
  });

  it("opens from the floating edge handle when closed", () => {
    render(<ThemeBuilderDrawer />);

    const floating = screen.getByRole("button", { name: "Open design controls" });
    expect(floating).not.toBeNull();

    fireEvent.click(floating);

    expect(screen.getByRole("dialog")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Open design controls" })).toBeNull();
  });

  it("closes with Escape and restores the floating trigger", () => {
    render(<ThemeBuilderDrawer />);
    fireEvent.click(screen.getByRole("button", { name: "themeBuilder.open" }));

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Open design controls" })).not.toBeNull();
  });

  it("closes when the overlay is pressed", async () => {
    render(<ThemeBuilderDrawer />);
    fireEvent.click(screen.getByRole("button", { name: "themeBuilder.open" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const overlay = document.querySelector(".theme-builder-overlay") as HTMLElement;
    expect(overlay).not.toBeNull();
    fireEvent.pointerDown(overlay);
    fireEvent.pointerUp(overlay);

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("collapses to a rail and expands again", () => {
    render(<ThemeBuilderDrawer />);

    fireEvent.click(screen.getByRole("button", { name: "themeBuilder.open" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.dataset.collapsed).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "Collapse drawer" }));
    expect(screen.getByRole("dialog").dataset.collapsed).toBe("true");
    expect(screen.queryByRole("tab", { name: "General" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Expand drawer" }));
    expect(screen.getByRole("dialog").dataset.collapsed).toBe("false");
    expect(screen.getByRole("tab", { name: "General" })).not.toBeNull();
  });
});
