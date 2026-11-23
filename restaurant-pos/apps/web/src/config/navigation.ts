import {
  Archive,
  Bell,
  BookOpen,
  Boxes,
  CalendarClock,
  CalendarDays,
  ChartNoAxesCombined,
  ChefHat,
  ClipboardCheck,
  ClipboardList,
  Clock,
  CloudUpload,
  Cog,
  FileBarChart,
  FileText,
  Flame,
  Gift,
  Landmark,
  Layers,
  LayoutDashboard,
  Package,
  Palette,
  Percent,
  RadioTower,
  Receipt,
  RotateCcw,
  Server,
  Settings,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Store,
  Table2,
  Trash,
  TrendingUp,
  Truck,
  Users,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { PERMISSIONS } from "@restaurant-pos/shared";
import type { BuiltInNavKey } from "@/store/themeBuilderStore";

/**
 * Central navigation registry. Desktop sidebar, mobile drawer, bottom nav,
 * search, quick actions and route guards all derive from this file so a screen
 * can only ever be defined once.
 */
export type NavKey =
  | BuiltInNavKey
  | "admin"
  | "mobile"
  | "backend"
  | "notifications"
  | "themeDesigner"
  | `custom-section-${string}`;
export type NavSectionId =
  | "overview"
  | "service"
  | "operations"
  | "kitchen"
  | "inventory"
  | "customers"
  | "workforce"
  | "finance"
  | "reports"
  | "business"
  | "automation"
  | "integrations"
  | "system"
  | "custom";

export type NavAction = "notifications";

export interface NavEntry {
  /** Stable identifier. Never derived from a translated label. */
  id: NavKey;
  labelKey: string;
  icon: LucideIcon;
  /** Internal route, optionally with a hash deep link. Omitted for actions. */
  to?: string;
  /** In-app action (no route) surfaced through nav surfaces. */
  action?: NavAction;
  /** Pinned to the header quick-action grid when the route has no hash. */
  quickAction?: boolean;
  permission?: string;
  /** Additional search terms; use plain words, never translated UI copy. */
  keywords?: string[];
}

export interface NavSection {
  id: NavSectionId;
  labelKey: string;
  icon: LucideIcon;
  items: NavEntry[];
}

export interface NavTarget {
  to: string;
  path: string;
  hash: string;
}

export function navTarget(to: string): NavTarget {
  const [path, hash = ""] = to.split("#");
  return { to, path, hash };
}

export function isNavItemActive(
  entry: NavEntry,
  pathname: string,
  hash: string,
): boolean {
  if (!entry.to) return false;
  const target = navTarget(entry.to);
  const pathActive =
    target.path === "/"
      ? pathname === "/"
      : pathname === target.path || pathname.startsWith(`${target.path}/`);
  if (!pathActive) return false;
  if (target.hash) return hash === target.hash;
  return !hash;
}

/** Prefers hash matches, then exact routes, then the most specific parent route. */
export function findActiveNavEntry<T extends NavEntry>(
  entries: readonly T[],
  pathname: string,
  hash: string,
): T | undefined {
  const candidates = entries.filter((entry) => isNavItemActive(entry, pathname, hash));
  return candidates.sort((left, right) => {
    const leftTarget = navTarget(left.to ?? "");
    const rightTarget = navTarget(right.to ?? "");
    const hashScore = Number(Boolean(rightTarget.hash)) - Number(Boolean(leftTarget.hash));
    if (hashScore !== 0) return hashScore;
    return rightTarget.path.length - leftTarget.path.length;
  })[0];
}

/** Used by the route guard: a mapped route is denied only when it has a permission. */
export function findNavEntryForPath(pathname: string): NavEntry | undefined {
  let best: NavEntry | undefined;
  for (const section of navigationSections) {
    for (const entry of section.items) {
      if (!entry.to) continue;
      const target = navTarget(entry.to);
      const matches =
        target.path === "/"
          ? pathname === "/"
          : pathname === target.path || pathname.startsWith(`${target.path}/`);
      if (!matches) continue;
      const bestPath = best?.to ? navTarget(best.to).path : "";
      if (!best || target.path.length > bestPath.length) best = entry;
    }
  }
  return best;
}

export const navigationSections: NavSection[] = [
  {
    id: "overview",
    labelKey: "app.groups.overview",
    icon: LayoutDashboard,
    items: [
      {
        id: "dashboard",
        labelKey: "nav.dashboard",
        icon: LayoutDashboard,
        to: "/",
        permission: PERMISSIONS.dashboard.view,
        keywords: ["home", "homepage", "muthal", "முகப்பு"],
      },
      {
        id: "notifications",
        labelKey: "nav.notifications",
        icon: Bell,
        action: "notifications",
        keywords: ["alerts", "messages", "அறிவிப்புகள்"],
      },
    ],
  },
  {
    id: "service",
    labelKey: "app.groups.sales",
    icon: ShoppingCart,
    items: [
      {
        id: "pos",
        labelKey: "nav.pos",
        icon: ShoppingCart,
        quickAction: true,
        to: "/pos",
        permission: PERMISSIONS.orders.view,
        keywords: ["billing", "checkout", "till", "விற்பனை"],
      },
      {
        id: "orders",
        labelKey: "nav.orders",
        icon: ClipboardList,
        quickAction: true,
        to: "/orders",
        permission: PERMISSIONS.orders.view,
        keywords: ["history", "order history", "ஆர்டர்கள்"],
      },
      {
        id: "pendingOrders",
        labelKey: "nav.pendingOrders",
        icon: Clock,
        to: "/orders#PENDING",
        permission: PERMISSIONS.orders.view,
      },
    ],
  },
  {
    id: "operations",
    labelKey: "app.groups.operations",
    icon: Table2,
    items: [
      {
        id: "tables",
        labelKey: "nav.tables",
        icon: Table2,
        to: "/tables",
        permission: PERMISSIONS.tables.view,
        keywords: ["floor", "dining", "மேசைகள்"],
      },
      {
        id: "reservations",
        labelKey: "nav.reservations",
        icon: CalendarClock,
        quickAction: true,
        to: "/reservations",
        permission: PERMISSIONS.tables.view,
        keywords: ["bookings", "முன்பதிவுகள்"],
      },
      {
        id: "drafts",
        labelKey: "nav.drafts",
        icon: CloudUpload,
        to: "/drafts",
        permission: "drafts.sync",
        keywords: ["held carts", "unsynced", "வரைவுகள்"],
      },
    ],
  },
  {
    id: "kitchen",
    labelKey: "app.groups.kitchen",
    icon: ChefHat,
    items: [
      {
        id: "kitchen",
        labelKey: "nav.kitchen",
        icon: ChefHat,
        quickAction: true,
        to: "/kitchen",
        permission: PERMISSIONS.kitchen.view,
        keywords: ["kds", "display", "சமையலறை"],
      },
      {
        id: "preparingOrders",
        labelKey: "nav.preparingOrders",
        icon: Flame,
        to: "/orders#PREPARING",
        permission: PERMISSIONS.orders.view,
      },
      {
        id: "menu",
        labelKey: "nav.menu",
        icon: BookOpen,
        quickAction: true,
        to: "/menu",
        permission: PERMISSIONS.menu.view,
        keywords: ["dishes", "items", "மெனு"],
      },
      {
        id: "recipes",
        labelKey: "nav.recipes",
        icon: ClipboardCheck,
        to: "/recipes",
        permission: "recipes.view",
        keywords: ["recipe costing", "food cost", "செய்முறைகள்"],
      },
      {
        id: "stations",
        labelKey: "nav.stations",
        icon: RadioTower,
        to: "/stations",
        permission: "stations.view",
        keywords: ["kitchen stations", "நிலையங்கள்"],
      },
    ],
  },
  {
    id: "inventory",
    labelKey: "app.groups.inventory",
    icon: Package,
    items: [
      {
        id: "inventory",
        labelKey: "nav.inventory",
        icon: Package,
        quickAction: true,
        to: "/inventory",
        permission: PERMISSIONS.inventory.view,
        keywords: ["stock", "godown", "இருப்பு"],
      },
      {
        id: "stockLevels",
        labelKey: "nav.stockLevels",
        icon: Boxes,
        to: "/inventory#stock",
        permission: PERMISSIONS.inventory.view,
      },
      {
        id: "batches",
        labelKey: "nav.batches",
        icon: Layers,
        to: "/inventory#batches",
        permission: PERMISSIONS.inventory.view,
        keywords: ["expiry", "காலாவதி"],
      },
      {
        id: "suppliers",
        labelKey: "nav.suppliers",
        icon: Truck,
        to: "/inventory#suppliers",
        permission: PERMISSIONS.inventory.view,
        keywords: ["vendors", "வழங்குநர்கள்"],
      },
      {
        id: "purchaseOrders",
        labelKey: "nav.purchaseOrders",
        icon: ClipboardCheck,
        to: "/inventory#purchaseOrders",
        permission: PERMISSIONS.inventory.view,
        keywords: ["goods receiving", "receive stock", "பொருள் பெறுதல்"],
      },
      {
        id: "purchaseOrderManagement",
        labelKey: "nav.purchaseOrderManagement",
        icon: FileText,
        quickAction: true,
        to: "/purchase-orders",
        permission: PERMISSIONS.inventory.manage,
        keywords: ["po", "procurement", "கொள்முதல்"],
      },
      {
        id: "waste",
        labelKey: "nav.waste",
        icon: Trash,
        quickAction: true,
        to: "/waste",
        permission: "waste.view",
        keywords: ["spoilage", "wastage", "வீண்"],
      },
    ],
  },
  {
    id: "customers",
    labelKey: "app.groups.customers",
    icon: Users,
    items: [
      {
        id: "customers",
        labelKey: "nav.customers",
        icon: Users,
        to: "/customers",
        permission: PERMISSIONS.customers.view,
        keywords: ["guests", "வாடிக்கையாளர்கள்"],
      },
      {
        id: "loyalty",
        labelKey: "nav.loyalty",
        icon: Gift,
        to: "/loyalty",
        permission: "loyalty.view",
        keywords: ["rewards", "points", "விசுவாசம்"],
      },
    ],
  },
  {
    id: "workforce",
    labelKey: "app.groups.workforce",
    icon: UsersRound,
    items: [
      {
        id: "staff",
        labelKey: "nav.staff",
        icon: UsersRound,
        quickAction: true,
        to: "/staff",
        permission: PERMISSIONS.staff.view,
        keywords: ["employees", "team", "பணியாளர்கள்"],
      },
      {
        id: "shifts",
        labelKey: "nav.shifts",
        icon: CalendarDays,
        to: "/shifts",
        permission: PERMISSIONS.staff.view,
        keywords: ["attendance", "cashup", "மாற்றுகள்"],
      },
    ],
  },
  {
    id: "finance",
    labelKey: "app.groups.finance",
    icon: Wallet,
    items: [
      {
        id: "invoices",
        labelKey: "nav.invoices",
        icon: Receipt,
        to: "/invoices",
        permission: PERMISSIONS.payments.view,
        keywords: ["bills", "gst invoice", "விலைப்பட்டியல்கள்"],
      },
      {
        id: "refunds",
        labelKey: "nav.refunds",
        icon: RotateCcw,
        to: "/refunds",
        permission: PERMISSIONS.payments.refund,
        keywords: ["returns", "பணத்திருப்பங்கள்"],
      },
      {
        id: "discounts",
        labelKey: "nav.discounts",
        icon: Percent,
        to: "/discounts",
        permission: PERMISSIONS.settings.manage,
        keywords: ["coupons", "offers", "தள்ளுபடிகள்"],
      },
      {
        id: "taxes",
        labelKey: "nav.taxes",
        icon: Landmark,
        to: "/taxes",
        permission: PERMISSIONS.settings.manage,
        keywords: ["gst", "vat", "வரி"],
      },
    ],
  },
  {
    id: "reports",
    labelKey: "app.groups.reports",
    icon: ChartNoAxesCombined,
    items: [
      {
        id: "reports",
        labelKey: "nav.reports",
        icon: ChartNoAxesCombined,
        quickAction: true,
        to: "/reports",
        permission: PERMISSIONS.reports.view,
        keywords: ["sales", "summary", "அறிக்கைகள்"],
      },
      {
        id: "allSummaries",
        labelKey: "nav.allSummaries",
        icon: FileBarChart,
        to: "/reports#summary",
        permission: PERMISSIONS.reports.view,
      },
      {
        id: "analytics",
        labelKey: "nav.analytics",
        icon: TrendingUp,
        quickAction: true,
        to: "/analytics",
        permission: PERMISSIONS.reports.view,
        keywords: ["forecast", "insights", "பகுப்பாய்வு"],
      },
    ],
  },
  {
    id: "business",
    labelKey: "app.groups.business",
    icon: Store,
    items: [
      {
        id: "branches",
        labelKey: "nav.branches",
        icon: Store,
        quickAction: true,
        to: "/branches",
        permission: PERMISSIONS.branches.view,
        keywords: ["outlets", "locations", "கிளைகள்"],
      },
      {
        id: "businessSettings",
        labelKey: "nav.businessSettings",
        icon: SlidersHorizontal,
        quickAction: true,
        to: "/business-settings",
        permission: PERMISSIONS.settings.view,
        keywords: ["profile", "hours", "வணிக அமைப்புகள்"],
      },
    ],
  },
  {
    id: "automation",
    labelKey: "app.groups.automation",
    icon: Cog,
    items: [
      {
        id: "workflowDashboard",
        labelKey: "nav.workflowDashboard",
        icon: LayoutDashboard,
        to: "/automation",
        permission: "automation.view",
        keywords: ["workflows", "automation", "automation.view"],
      },
      {
        id: "workflowBuilder",
        labelKey: "nav.workflowBuilder",
        icon: SlidersHorizontal,
        to: "/automation#builder",
        permission: "automation.view",
        keywords: ["builder", "designer", "workflow"],
      },
      {
        id: "approvalCenter",
        labelKey: "nav.approvalCenter",
        icon: ClipboardCheck,
        to: "/automation#approvals",
        permission: "approvals.manage",
        keywords: ["approvals", "review", "approvals.manage"],
      },
      {
        id: "scheduledTasks",
        labelKey: "nav.scheduledTasks",
        icon: CalendarClock,
        to: "/automation#scheduled-tasks",
        permission: "automation.view",
        keywords: ["schedule", "cron", "jobs"],
      },
      {
        id: "automationRules",
        labelKey: "nav.automationRules",
        icon: FileText,
        to: "/automation#rules",
        permission: "automation.view",
        keywords: ["rules", "conditions", "workflow"],
      },
      {
        id: "eventTriggers",
        labelKey: "nav.eventTriggers",
        icon: RadioTower,
        to: "/automation#triggers",
        permission: "automation.view",
        keywords: ["events", "triggers", "workflow"],
      },
      {
        id: "executionHistory",
        labelKey: "nav.executionHistory",
        icon: Archive,
        to: "/automation#execution-history",
        permission: "automation.view",
        keywords: ["runs", "history", "executions"],
      },
      {
        id: "failedJobs",
        labelKey: "nav.failedJobs",
        icon: RotateCcw,
        to: "/automation#failed-jobs",
        permission: "automation.view",
        keywords: ["errors", "retry", "jobs"],
      },
    ],
  },
  {
    id: "integrations",
    labelKey: "app.groups.integrations",
    icon: CloudUpload,
    items: [
      {
        id: "integrationDashboard",
        labelKey: "nav.integrationDashboard",
        icon: LayoutDashboard,
        to: "/integrations",
        permission: "integrations.view",
        keywords: ["connections", "integrations", "integrations.view"],
      },
      {
        id: "paymentGateways",
        labelKey: "nav.paymentGateways",
        icon: Wallet,
        to: "/integrations#payment-gateways",
        permission: "integrations.view",
        keywords: ["payments", "gateway", "stripe"],
      },
      {
        id: "onlineOrdering",
        labelKey: "nav.onlineOrdering",
        icon: ShoppingCart,
        to: "/integrations#online-ordering",
        permission: "integrations.view",
        keywords: ["online", "orders", "channels"],
      },
      {
        id: "deliveryPlatforms",
        labelKey: "nav.deliveryPlatforms",
        icon: Truck,
        to: "/integrations#delivery-platforms",
        permission: "integrations.view",
        keywords: ["delivery", "swiggy", "zomato"],
      },
      {
        id: "accountingIntegrations",
        labelKey: "nav.accountingIntegrations",
        icon: Receipt,
        to: "/integrations#accounting",
        permission: "integrations.view",
        keywords: ["accounting", "ledger", "sync"],
      },
      {
        id: "taxIntegrations",
        labelKey: "nav.taxIntegrations",
        icon: Landmark,
        to: "/integrations#tax",
        permission: "integrations.view",
        keywords: ["tax", "gst", "filing"],
      },
      {
        id: "emailSms",
        labelKey: "nav.emailSms",
        icon: Bell,
        to: "/integrations#messaging",
        permission: "integrations.view",
        keywords: ["email", "sms", "notifications"],
      },
      {
        id: "apiManagement",
        labelKey: "nav.apiManagement",
        icon: Server,
        to: "/integrations#api-management",
        permission: "integrations.view",
        keywords: ["api", "keys", "tokens"],
      },
      {
        id: "webhooks",
        labelKey: "nav.webhooks",
        icon: RadioTower,
        to: "/integrations#webhooks",
        permission: "integrations.view",
        keywords: ["webhook", "events", "callbacks"],
      },
      {
        id: "externalSync",
        labelKey: "nav.externalSync",
        icon: CloudUpload,
        to: "/integrations#external-sync",
        permission: "integrations.view",
        keywords: ["sync", "external", "integration"],
      },
      {
        id: "integrationLogs",
        labelKey: "nav.integrationLogs",
        icon: FileBarChart,
        to: "/integrations#logs",
        permission: "integrations.view",
        keywords: ["logs", "history", "delivery"],
      },
    ],
  },
  {
    id: "system",
    labelKey: "app.groups.system",
    icon: Cog,
    items: [
      {
        id: "settings",
        labelKey: "nav.settings",
        icon: Settings,
        to: "/settings",
        permission: PERMISSIONS.settings.view,
        keywords: ["preferences", "theme", "அமைப்புகள்"],
      },
      {
        id: "themeDesigner",
        labelKey: "nav.themeDesigner",
        icon: Palette,
        to: "/theme-designer",
        permission: PERMISSIONS.settings.manage,
        keywords: ["design", "colors", "components", "preview", "தீம்", "வடிவமைப்பு"],
      },
      {
        id: "audit",
        labelKey: "nav.audit",
        icon: Archive,
        to: "/audit",
        permission: "audit.view",
        keywords: ["logs", "history", "தணிக்கை"],
      },
      {
        id: "admin",
        labelKey: "nav.admin",
        icon: ShieldCheck,
        to: "/admin",
        permission: "superadmin",
        keywords: ["roles", "permissions", "பங்குகள்"],
      },
      {
        id: "mobile",
        labelKey: "nav.mobile",
        icon: Smartphone,
        to: "/admin/mobile",
        permission: "superadmin",
        keywords: ["apk", "app", "மொபைல்"],
      },
      {
        id: "backend",
        labelKey: "nav.backend",
        icon: Server,
        to: "/admin/backend",
        permission: "superadmin",
        keywords: ["api", "swagger", "பேக்எண்ட்"],
      },
    ],
  },
];

/** Primary actions pinned to the mobile bottom bar. Everything else stays in More. */
export const mobilePrimaryNavIds: NavKey[] = ["dashboard", "pos", "orders", "kitchen"];

export function allNavEntries(): NavEntry[] {
  return navigationSections.flatMap((section) => section.items);
}

export function matchesNavSearch(
  entry: NavEntry,
  translatedLabel: string,
  translatedSection: string,
  query: string,
): boolean {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return true;
  const haystack = [translatedLabel, translatedSection, ...(entry.keywords ?? [])]
    .join(" ")
    .toLocaleLowerCase();
  return haystack.includes(needle);
}
