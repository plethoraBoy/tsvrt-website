import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, click, render, screen } from "./render";
import { describe, expect, it, vi } from "vitest";
import CustomersPage from "../pages/CustomersPage";
import { useLocaleStore } from "../store/localeStore";

vi.mock("../lib/api", () => ({
  default: {
    get: vi.fn(async () => ({ data: [] })),
    post: vi.fn(async () => ({ data: {} })),
  },
}));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <CustomersPage />
    </QueryClientProvider>,
  );
}

describe("localized forms", () => {
  it("translates customer form labels, placeholders and actions in both languages", async () => {
    renderPage();

    click(await screen.findByRole("button", { name: "Add customer" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Name")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Phone")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Email")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Address")).toBeInTheDocument();

    act(() => useLocaleStore.getState().setLocale("ta"));

    expect(screen.getByRole("button", { name: "வாடிக்கையாளரைச் சேர்" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("பெயர்")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("தொலைபேசி")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("மின்னஞ்சல்")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("முகவரி")).toBeInTheDocument();

    click(screen.getByRole("button", { name: "ரத்து" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
