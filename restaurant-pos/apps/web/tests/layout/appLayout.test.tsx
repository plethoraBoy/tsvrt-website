import type { ComponentProps, ReactNode } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AppLayout from "@/components/layout/AppLayout";

const mocks = vi.hoisted(() => ({
  logout: vi.fn(),
  replace: vi.fn(),
  user: {
    id: "1",
    name: "Ada Manager",
    email: "ada@example.com",
    role: "Manager",
    branchName: "Main branch",
  },
}));

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "en",
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...props }: ComponentProps<"a">) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  usePathname: () => "/orders",
  useRouter: () => ({ replace: mocks.replace }),
}));

vi.mock("@/store/authStore", () => ({
  useAuthStore: (selector: (state: unknown) => unknown) =>
    selector({ user: mocks.user, logout: mocks.logout }),
}));

vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({ can: () => true, isSuperAdmin: false, permissions: [], user: mocks.user }),
}));

vi.mock("@/hooks/useHash", () => ({ useHash: () => "" }));

vi.mock("@/store/themeBuilderStore", () => ({
  useThemeBuilderStore: (selector: (state: unknown) => unknown) =>
    selector({ config: { navigation: [], sections: [] } }),
  safeInternalHref: (href: string) =>
    href.startsWith("/") && !href.startsWith("//") ? href : null,
}));

vi.mock("@/components/layout/LocaleSwitcher", () => ({ default: () => null }));
vi.mock("@/components/layout/ThemeSwitcher", () => ({ default: () => null }));
vi.mock("@/components/layout/ThemeToggle", () => ({ default: () => null }));
vi.mock("@/components/layout/ThemeBuilderDrawer", () => ({ default: () => null }));

vi.mock("@restaurant-pos/ui", () => {
  const Box = ({ children }: { children?: ReactNode }) => <div>{children}</div>;
  return {
    Dialog: ({ open, children }: { open?: boolean; children?: ReactNode }) =>
      open ? <div>{children}</div> : null,
    DialogContent: Box,
    DialogHeader: Box,
    DialogTitle: Box,
    Dropdown: Box,
    DropdownContent: Box,
    DropdownItem: Box,
    DropdownSeparator: () => null,
    DropdownTrigger: Box,
    Tooltip: ({ children }: { children: ReactNode }) => <>{children}</>,
  };
});

describe("AppLayout navigation chrome", () => {
  afterEach(cleanup);

  it("renders every default group label and marks the active link", () => {
    render(
      <AppLayout>
        <div>page content</div>
      </AppLayout>
    );

    const primaryNav = screen.getByRole("navigation", { name: "app.shell.primaryNavigation" });
    for (const label of [
      "app.groups.service",
      "app.groups.kitchen",
      "app.groups.supply",
      "app.groups.people",
      "app.groups.insights",
      "app.groups.business",
      "app.groups.system",
    ]) {
      expect(within(primaryNav).getByText(label)).not.toBeNull();
    }

    expect(within(primaryNav).getByRole("link", { name: "nav.orders" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("exposes workflow deep links without adding routes", () => {
    render(
      <AppLayout>
        <div>page content</div>
      </AppLayout>
    );

    for (const [name, href] of [
      ["nav.pendingOrders", "/orders#PENDING"],
      ["nav.preparingOrders", "/orders#PREPARING"],
      ["nav.suppliers", "/inventory#suppliers"],
      ["nav.purchaseOrders", "/inventory#purchaseOrders"],
      ["nav.stockLevels", "/inventory#stock"],
      ["nav.batches", "/inventory#batches"],
      ["nav.allSummaries", "/reports#summary"],
    ] as const) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
    }
  });

  it("exposes every basic-to-advanced section in the expanded navigation", () => {
    render(
      <AppLayout>
        <div>page content</div>
      </AppLayout>
    );

    for (const [name, href] of [
      ["nav.reservations", "/reservations"],
      ["nav.drafts", "/drafts"],
      ["nav.recipes", "/recipes"],
      ["nav.stations", "/stations"],
      ["nav.purchaseOrderManagement", "/purchase-orders"],
      ["nav.waste", "/waste"],
      ["nav.shifts", "/shifts"],
      ["nav.loyalty", "/loyalty"],
      ["nav.analytics", "/analytics"],
      ["nav.branches", "/branches"],
      ["nav.discounts", "/discounts"],
      ["nav.refunds", "/refunds"],
      ["nav.invoices", "/invoices"],
      ["nav.taxes", "/taxes"],
      ["nav.businessSettings", "/business-settings"],
      ["nav.audit", "/audit"],
    ] as const) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
    }
  });
});
