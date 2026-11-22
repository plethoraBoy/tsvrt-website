import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeBuilder from "@/components/settings/ThemeBuilder";
import ThemeDesignerStudio from "@/components/settings/ThemeDesignerStudio";
import { useThemeBuilderStore } from "@/store/themeBuilderStore";

const toastMock = vi.fn(() => "toast-id");

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "en",
}));

vi.mock("@restaurant-pos/ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@restaurant-pos/ui")>();
  return {
    ...actual,
    useToast: () => ({ toast: toastMock, dismiss: vi.fn() }),
  };
});

beforeEach(() => {
  localStorage.clear();
  toastMock.mockClear();
  act(() => useThemeBuilderStore.getState().reset());
});

afterEach(() => {
  cleanup();
});

function expectTab(name: string, present: boolean) {
  const tab = screen.queryByRole("tab", { name });
  if (present) {
    expect(tab).not.toBeNull();
  } else {
    expect(tab).toBeNull();
  }
}

describe("theme workspaces", () => {
  it("shows designer settings without advanced builder tabs or a component editor", () => {
    render(<ThemeBuilder scope="designer" />);

    expectTab("General", true);
    expectTab("Colors", true);
    expectTab("Contrast & accessibility", true);
    expectTab("Components", false);
    expectTab("Layout", false);
    expectTab("Typography", false);
    expectTab("Advanced", false);
    expect(screen.queryByText("Component token editor")).toBeNull();
  });

  it("shows builder controls without independent color token tabs", () => {
    render(<ThemeBuilder scope="builder" />);

    expectTab("General", true);
    expectTab("Layout", true);
    expectTab("Typography", true);
    expectTab("Effects", true);
    expectTab("Advanced", true);
    expectTab("Colors", false);
    expectTab("Components", false);
    expectTab("Contrast & accessibility", false);
  });

  it("keeps every app-wide tab available in the full workspace, but no Components tab", () => {
    render(<ThemeBuilder />);

    for (const name of [
      "General",
      "Colors",
      "Layout",
      "Typography",
      "Effects",
      "Advanced",
      "Contrast & accessibility",
    ]) {
      expectTab(name, true);
    }
    expectTab("Components", false);
  });

  it("renders the three-panel preview studio with real shared components", () => {
    render(<ThemeDesignerStudio />);

    expect(screen.getByText("Component preview studio")).not.toBeNull();
    expect(screen.getByRole("complementary", { name: "Component explorer" })).not.toBeNull();
    expect(screen.getByRole("complementary", { name: "Settings" })).not.toBeNull();
    expect(screen.getAllByRole("button", { name: "Save order" }).length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByText(/Not implemented as shared components \(\d+\)/)
    ).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Card" }));
    expect(screen.getAllByText("Service summary")).toHaveLength(2);
  });

  it("filters the component explorer without hiding unavailable components", () => {
    render(<ThemeDesignerStudio />);

    fireEvent.change(screen.getByLabelText("Search components"), {
      target: { value: "toast" },
    });

    expect(screen.getByRole("button", { name: "Toast" })).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Card" })).toBeNull();
    expect(
      screen.getByText(/Not implemented as shared components \(\d+\)/)
    ).not.toBeNull();
  });

  it("edits only the selected mode and triggers real application toasts", () => {
    const { container } = render(<ThemeDesignerStudio />);

    fireEvent.change(screen.getByLabelText("Radius"), { target: { value: "18" } });
    expect(useThemeBuilderStore.getState().config.components.button?.light.radius).toBe(18);

    const light = container.querySelector('[data-studio-preview="light"]') as HTMLElement;
    const dark = container.querySelector('[data-studio-preview="dark"]') as HTMLElement;
    expect(light.style.getPropertyValue("--button-primary-radius")).toBe("18px");
    expect(dark.style.getPropertyValue("--button-primary-radius")).not.toBe("18px");

    fireEvent.click(screen.getByRole("button", { name: "Toast" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Test Success" })[0]);
    expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({ tone: "success" }));
  });
});
