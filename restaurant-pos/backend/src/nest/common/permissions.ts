/** Local copy of the shared permission vocabulary (packages/shared) kept
 * dependency-free so the backend still installs with standalone npm. */
export const PERMISSIONS = {
  dashboard: { view: "dashboard.view" },
  orders: { view: "orders.view", create: "orders.create", update: "orders.update", cancel: "orders.cancel" },
  kitchen: { view: "kitchen.view", update: "kitchen.update" },
  menu: { view: "menu.view", manage: "menu.manage" },
  tables: { view: "tables.view", manage: "tables.manage" },
  inventory: { view: "inventory.view", manage: "inventory.manage" },
  customers: { view: "customers.view", manage: "customers.manage" },
  staff: { view: "staff.view", manage: "staff.manage" },
  reports: { view: "reports.view", export: "reports.export" },
  payments: { view: "payments.view", refund: "payments.refund", cashAdjust: "payments.cashAdjust" },
  settings: { view: "settings.view", manage: "settings.manage" },
  branches: { view: "branches.view", manage: "branches.manage" },
} as const;

const ALL = Object.values(PERMISSIONS).flatMap((group) => Object.values(group));

export const ROLE_PERMISSIONS: Record<string, readonly string[]> = {
  "SUPER_ADMIN": ["*"],
  "RESTAURANT_OWNER": ["*"],
  "BRANCH_MANAGER": ALL,
  "CASHIER": [
    PERMISSIONS.dashboard.view,
    PERMISSIONS.orders.view,
    PERMISSIONS.orders.create,
    PERMISSIONS.orders.update,
    PERMISSIONS.tables.view,
    PERMISSIONS.menu.view,
    PERMISSIONS.customers.view,
    PERMISSIONS.customers.manage,
    PERMISSIONS.payments.view,
    PERMISSIONS.reports.view,
  ],
  "WAITER": [PERMISSIONS.orders.view, PERMISSIONS.orders.create, PERMISSIONS.tables.view, PERMISSIONS.tables.manage, PERMISSIONS.menu.view, PERMISSIONS.kitchen.view],
  "KITCHEN_STAFF": [PERMISSIONS.kitchen.view, PERMISSIONS.kitchen.update, PERMISSIONS.orders.view],
  "INVENTORY_MANAGER": [PERMISSIONS.dashboard.view, PERMISSIONS.inventory.view, PERMISSIONS.inventory.manage, PERMISSIONS.menu.view, PERMISSIONS.reports.view, PERMISSIONS.reports.export],
  "ACCOUNTANT": [PERMISSIONS.dashboard.view, PERMISSIONS.payments.view, PERMISSIONS.reports.view, PERMISSIONS.reports.export, PERMISSIONS.customers.view],
};

export const ADMIN_ROLES = new Set(["SUPER_ADMIN", "RESTAURANT_OWNER", "Super Admin", "Restaurant Owner"]);

/** Legacy permission keys created by prisma/seed.ts. */
export const LEGACY_PERMISSION_MAP: Record<string, string> = {
  manage_menu: "menu.manage",
  manage_orders: "orders.update",
  manage_tables: "tables.manage",
  manage_inventory: "inventory.manage",
  manage_staff: "staff.manage",
  manage_customers: "customers.manage",
  view_reports: "reports.view",
  process_refunds: "payments.refund",
  manage_settings: "settings.manage",
};

function matches(granted: string, required: string): boolean {
  if (granted === "*" || granted === required) return true;
  return granted.endsWith(".*") && required.startsWith(granted.slice(0, -1));
}

export function hasPermission(granted: readonly string[] | undefined, required: string): boolean {
  return !!granted?.some((permission) => matches(permission, required));
}

export function permissionsForRole(roleName: string): string[] {
  // Seed role names use spaces ("Kitchen Staff") while the vocabulary uses
  // underscores ("KITCHEN_STAFF"), so normalize before looking up grants.
  const normalized = roleName.toUpperCase().replace(/\s+/g, "_");
  return [...(ROLE_PERMISSIONS[normalized] ?? [])];
}
