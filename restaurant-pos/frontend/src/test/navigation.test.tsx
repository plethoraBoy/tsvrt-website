import { act, change, render, screen } from "./render";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import AppLayout from "../components/layout/AppLayout";
import { useLocaleStore } from "../store/localeStore";

describe("navigation localization", () => {
  it("translates nav links and switches them without a reload", () => {
    render(
      <MemoryRouter initialEntries={["/orders"]}>
        <AppLayout />
      </MemoryRouter>,
    );

    const ordersLink = screen.getByRole("link", { name: "Orders" });
    const posLink = screen.getByRole("link", { name: "POS Terminal" });
    expect(ordersLink).toBeInTheDocument();
    expect(posLink).toBeInTheDocument();

    const languageSelect = screen.getAllByRole("combobox", { name: "Language" })[0]!;
    change(languageSelect, "ta");

    expect(screen.getByRole("link", { name: "ஆர்டர்கள்" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "POS முனையம்" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Orders" })).not.toBeInTheDocument();

    act(() => useLocaleStore.getState().setLocale("en"));
    expect(screen.getByRole("link", { name: "Orders" })).toBeInTheDocument();
  });
});
