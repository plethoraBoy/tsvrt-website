import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, click, render, screen } from "./render";
import { describe, expect, it, vi } from "vitest";
import OrdersPage from "../pages/OrdersPage";
import { useLocaleStore } from "../store/localeStore";

vi.mock("../lib/api", () => ({
  default: {
    get: vi.fn(async (url: string) => {
      if (url === "/orders") {
        return {
          data: [
            {
              id: "o1",
              orderNumber: "A-1",
              type: "DINE_IN",
              status: "PENDING",
              table: { number: "4" },
              total: 10000,
              createdAt: new Date("2026-01-01T10:00:00Z").toISOString(),
              items: [],
            },
          ],
        };
      }
      if (url === "/orders/o1") {
        return { data: { invoice: { invoiceNumber: "INV-1", cgst: 100, sgst: 100 } } };
      }
      return { data: [] };
    }),
    post: vi.fn(async () => ({ data: {} })),
    patch: vi.fn(async () => ({ data: {} })),
  },
}));

describe("receipt labels", () => {
  it("localizes payment and receipt text after recording a payment", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <OrdersPage />
      </QueryClientProvider>,
    );

    click(await screen.findByRole("button", { name: "Pay" }));
    expect(await screen.findByRole("dialog", { name: "Payment for A-1" })).toBeInTheDocument();
    click(screen.getByRole("button", { name: "Record payment" }));

    expect(await screen.findByText(/INV-1/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Print receipt" })).toBeInTheDocument();

    act(() => useLocaleStore.getState().setLocale("ta"));

    expect(screen.getByRole("dialog", { name: "A-1 கட்டணம்" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ரசீதை அச்சிடு" })).toBeInTheDocument();
    expect(screen.getByText(/INV-1/)).toBeInTheDocument();
  });
});
