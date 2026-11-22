"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Archive,
  BarChart3,
  Bell,
  BookOpen,
  Boxes,
  CalendarClock,
  ChefHat,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Cog,
  Command,
  CookingPot,
  CloudUpload,
  FileBarChart,
  Flame,
  Gift,
  House,
  Layers,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  MapPin,
  Menu,
  Package,
  Percent,
  RadioTower,
  Receipt,
  RotateCcw,
  Search,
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
  Utensils,
  Users,
  UsersRound,
  X,
  Zap,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownSeparator,
  DropdownTrigger,
  Tooltip,
} from "@restaurant-pos/ui";
import LocaleSwitcher from "@/components/layout/LocaleSwitcher";
import ThemeBuilderDrawer from "@/components/layout/ThemeBuilderDrawer";
import ThemeSwitcher from "@/components/layout/ThemeSwitcher";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { cn } from "@/lib/cn";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useAuthStore } from "@/store/authStore";
import { usePermissions } from "@/hooks/usePermissions";
import { useHash } from "@/hooks/useHash";
import { PERMISSIONS } from "@restaurant-pos/shared";
import {
  type BuiltInNavKey,
  safeInternalHref,
  useThemeBuilderStore,
} from "@/store/themeBuilderStore";

type NavKey = BuiltInNavKey | "admin" | "mobile" | "backend" | "taxes" | "custom-section";

// Hash fragments let one process page expose several focused entry points
// without creating new routes or permissions.
type NavTarget = {
  to: string;
  path: string;
  hash: string;
};

function navTarget(to: string): NavTarget {
  const [path, hash = ""] = to.split("#");
  return { to, path, hash };
}

type NavItem = {
  to: string;
  key: NavKey;
  icon: typeof LayoutDashboard;
  label: string;
  permission?: string;
};

type NavGroup = {
  id: string;
  label: string;
  items: NavItem[];
};

type DefaultNavGroup = {
  id: string;
  labelKey: string;
  items: Array<Omit<NavItem, "label">>;
};

const defaultNavGroups: DefaultNavGroup[] = [
  {
    id: "service",
    labelKey: "app.groups.service",
    items: [
      { to: "/", key: "dashboard", icon: LayoutDashboard, permission: PERMISSIONS.dashboard.view },
      { to: "/pos", key: "pos", icon: Utensils, permission: PERMISSIONS.orders.view },
      { to: "/orders", key: "orders", icon: ClipboardList, permission: PERMISSIONS.orders.view },
      {
        to: "/orders#PENDING",
        key: "pendingOrders",
        icon: Clock,
        permission: PERMISSIONS.orders.view,
      },
      { to: "/reservations", key: "reservations", icon: CalendarClock, permission: "reservations.view" },
      { to: "/drafts", key: "drafts", icon: CloudUpload, permission: "drafts.sync" },
      { to: "/tables", key: "tables", icon: Table2, permission: PERMISSIONS.tables.view },
    ],
  },
  {
    id: "kitchen",
    labelKey: "app.groups.kitchen",
    items: [
      { to: "/kitchen", key: "kitchen", icon: ChefHat, permission: PERMISSIONS.kitchen.view },
      {
        to: "/orders#PREPARING",
        key: "preparingOrders",
        icon: Flame,
        permission: PERMISSIONS.orders.view,
      },
      { to: "/menu", key: "menu", icon: Utensils, permission: PERMISSIONS.menu.view },
      { to: "/recipes", key: "recipes", icon: BookOpen, permission: "recipes.view" },
      { to: "/stations", key: "stations", icon: RadioTower, permission: "stations.view" },
    ],
  },
  {
    id: "supply",
    labelKey: "app.groups.supply",
    items: [
      { to: "/inventory", key: "inventory", icon: Package, permission: PERMISSIONS.inventory.view },
      {
        to: "/inventory#suppliers",
        key: "suppliers",
        icon: Truck,
        permission: PERMISSIONS.inventory.view,
      },
      {
        to: "/inventory#purchaseOrders",
        key: "purchaseOrders",
        icon: ShoppingCart,
        permission: PERMISSIONS.inventory.view,
      },
      {
        to: "/inventory#stock",
        key: "stockLevels",
        icon: Boxes,
        permission: PERMISSIONS.inventory.view,
      },
      {
        to: "/inventory#batches",
        key: "batches",
        icon: Layers,
        permission: PERMISSIONS.inventory.view,
      },
      {
        to: "/purchase-orders",
        key: "purchaseOrderManagement",
        icon: ClipboardCheck,
        permission: PERMISSIONS.inventory.manage,
      },
      { to: "/waste", key: "waste", icon: Trash, permission: "waste.view" },
    ],
  },
  {
    id: "people",
    labelKey: "app.groups.people",
    items: [
      { to: "/customers", key: "customers", icon: Users, permission: PERMISSIONS.customers.view },
      { to: "/staff", key: "staff", icon: UsersRound, permission: PERMISSIONS.staff.view },
      { to: "/shifts", key: "shifts", icon: CalendarClock, permission: PERMISSIONS.staff.view },
      { to: "/loyalty", key: "loyalty", icon: Gift, permission: "loyalty.view" },
    ],
  },
  {
    id: "insights",
    labelKey: "app.groups.insights",
    items: [
      { to: "/reports", key: "reports", icon: BarChart3, permission: PERMISSIONS.reports.view },
      {
        to: "/reports#summary",
        key: "allSummaries",
        icon: FileBarChart,
        permission: PERMISSIONS.reports.view,
      },
      { to: "/analytics", key: "analytics", icon: TrendingUp, permission: PERMISSIONS.reports.view },
    ],
  },
  {
    id: "business",
    labelKey: "app.groups.business",
    items: [
      { to: "/branches", key: "branches", icon: Store, permission: PERMISSIONS.branches.view },
      { to: "/discounts", key: "discounts", icon: Percent, permission: PERMISSIONS.payments.view },
      { to: "/refunds", key: "refunds", icon: RotateCcw, permission: PERMISSIONS.payments.refund },
      { to: "/invoices", key: "invoices", icon: Receipt, permission: PERMISSIONS.payments.view },
      { to: "/taxes", key: "taxes", icon: Percent, permission: PERMISSIONS.settings.view },
    ],
  },
  {
    id: "system",
    labelKey: "app.groups.system",
    items: [
      { to: "/settings", key: "settings", icon: Settings, permission: PERMISSIONS.settings.view },
      {
        to: "/business-settings",
        key: "businessSettings",
        icon: SlidersHorizontal,
        permission: PERMISSIONS.settings.view,
      },
      { to: "/audit", key: "audit", icon: Archive, permission: "audit.view" },
      { to: "/admin", key: "admin", icon: ShieldCheck, permission: PERMISSIONS.roles.view },
      { to: "/admin/mobile", key: "mobile", icon: Smartphone, permission: PERMISSIONS.roles.view },
      { to: "/admin/backend", key: "backend", icon: Server, permission: PERMISSIONS.roles.view },
    ],
  },
];

const groupIcons: Record<string, typeof LayoutDashboard> = {
  service: Zap,
  kitchen: CookingPot,
  supply: Truck,
  people: UsersRound,
  insights: Lightbulb,
  business: Store,
  system: Cog,
  custom: LayoutDashboard,
};

let clockTimestamp = 0;
let clockInterval: number | undefined;
const clockListeners = new Set<() => void>();

function subscribeClock(listener: () => void) {
  clockListeners.add(listener);
  if (typeof window !== "undefined" && clockInterval === undefined) {
    clockTimestamp = Date.now();
    clockInterval = window.setInterval(() => {
      clockTimestamp = Date.now();
      clockListeners.forEach((tick) => tick());
    }, 60_000);
  }

  return () => {
    clockListeners.delete(listener);
    if (typeof window !== "undefined" && clockListeners.size === 0 && clockInterval !== undefined) {
      window.clearInterval(clockInterval);
      clockInterval = undefined;
    }
  };
}

function useClock() {
  return useSyncExternalStore(
    subscribeClock,
    () => clockTimestamp,
    () => 0
  );
}

function subscribeNoop() {
  return () => {};
}

function getShortcutHint() {
  return typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform)
    ? "⌘K"
    : "Ctrl K";
}

function getServerShortcutHint() {
  return "Ctrl K";
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const locale = useLocale();
  const user = useAuthStore((state) => state.user);
  const { can } = usePermissions();
  const logout = useAuthStore((state) => state.logout);
  const router = useRouter();
  const pathname = usePathname();
  const hash = useHash();
  const now = useClock();
  const themeBuilderConfig = useThemeBuilderStore((state) => state.config);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    service: true,
    kitchen: true,
    supply: true,
    people: true,
    insights: true,
    business: true,
    system: true,
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const shortcutHint = useSyncExternalStore(subscribeNoop, getShortcutHint, getServerShortcutHint);

  const isActive = useCallback(
    (to: string) => {
      const target = navTarget(to);
      const pathActive =
        target.path === "/"
          ? pathname === "/"
          : pathname === target.path || pathname.startsWith(`${target.path}/`);
      if (!pathActive) return false;
      if (target.hash) return hash === target.hash;
      return !hash;
    },
    [pathname, hash],
  );

  const navGroups = useMemo<NavGroup[]>(() => {
    const preferences = new Map(themeBuilderConfig.navigation.map((pref) => [pref.key, pref]));

    const groups: NavGroup[] = defaultNavGroups
      .map((group) => ({
        id: group.id,
        label: t(group.labelKey),
        items: group.items
          .map((item, index) => {
            const preference = preferences.get(item.key as BuiltInNavKey);
            const order = preference
              ? themeBuilderConfig.navigation.findIndex((entry) => entry.key === item.key)
              : index;
            return {
              ...item,
              label: preference?.label?.trim() || t(`nav.${item.key}`),
              visible: preference?.visible ?? true,
              order,
            };
          })
          .filter((item) => item.visible && can(item.permission))
          .sort((left, right) => left.order - right.order)
          .map((item) => ({
            to: item.to,
            key: item.key,
            icon: item.icon,
            label: item.label,
            permission: item.permission,
          })),
      }))
      .filter((group) => group.items.length > 0);

    const customItems: NavItem[] = themeBuilderConfig.sections
      .filter((section) => section.visible && section.showInNav)
      .map((section) => ({
        to: safeInternalHref(section.href) ?? `/#custom-${section.id}`,
        key: "custom-section",
        icon: LayoutDashboard,
        label: section.title.trim() || t("themeBuilder.sections.newTitle"),
        permission: undefined,
      }));

    if (customItems.length > 0) {
      groups.push({
        id: "custom",
        label: t("themeBuilder.navigation.customGroup"),
        items: customItems,
      });
    }

    return groups;
  }, [t, themeBuilderConfig, can]);

  const navItems = useMemo(() => navGroups.flatMap((group) => group.items), [navGroups]);

  let currentNav: { group: string; item: NavItem } | null = null;
  for (const group of navGroups) {
    const item = group.items.find((candidate) => isActive(candidate.to));
    if (item) {
      currentNav = { group: group.label, item };
      break;
    }
  }

  const currentLabel = currentNav?.item.label ?? t("nav.dashboard");
  const breadcrumb: Array<{ label: string; href?: string }> = [
    { label: t("app.shell.home"), href: "/" },
  ];
  if (currentNav?.group && currentNav.group !== currentNav.item.label) {
    breadcrumb.push({ label: currentNav.group });
  }
  breadcrumb.push({ label: currentNav?.item.label ?? t("nav.dashboard") });
  const branchLabel = user?.branchName ?? t("app.shell.mainBranch");

  const searchResults = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return navItems;
    return navItems.filter((item) => item.label.toLowerCase().includes(query));
  }, [navItems, search]);

  const formattedDate = useMemo(() => {
    if (!now) return "";
    return new Intl.DateTimeFormat(locale === "ta" ? "ta-IN" : "en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(now));
  }, [now, locale]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  const renderNavItem = (item: NavItem, index: number) => {
    const Icon = item.icon;
    const active = isActive(item.to);
    const link = (
      <Link
        href={item.to}
        onClick={() => setMobileOpen(false)}
        className={cn("nav-link py-3 md:py-2.5", active && "nav-link-active nav-link--active")}
        data-active={active ? "true" : undefined}
        aria-current={active ? "page" : undefined}
      >
        <Icon size={18} className="shrink-0" aria-hidden />
        {!collapsed ? <span className="min-w-0 flex-1 truncate">{item.label}</span> : null}
        {active ? <span className="nav-link__dot" aria-hidden /> : null}
        {collapsed && active ? <span className="sr-only">{item.label}</span> : null}
      </Link>
    );

    return (
      <li key={`${item.key}-${item.to}-${index}`}>
        {collapsed ? (
          <Tooltip content={item.label} side="right">
            {link}
          </Tooltip>
        ) : (
          link
        )}
      </li>
    );
  };

  return (
    <div
      className="app-shell flex min-h-0 overflow-hidden"
      // The current shell is a fixed standard/drawer/solid layout; these hooks
      // keep the shared CSS and integration tests aligned with that behaviour.
      data-nav-layout="standard"
      data-mobile-nav="drawer"
      data-nav-surface="solid"
    >
      {mobileOpen ? (
        <button
          type="button"
          aria-label={t("common.actions.close")}
          className="fixed inset-0 z-30 bg-overlay md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        data-collapsed={collapsed ? "true" : "false"}
        className={cn(
          "sidebar fixed inset-y-0 left-0 z-40 flex w-[min(var(--layout-sidebar-mobile-width),var(--layout-sidebar-mobile-viewport-max))] flex-col transition-[width,transform] duration-[var(--theme-sidebar-collapse-ms)] md:static md:w-[var(--theme-sidebar-width)] md:translate-x-0",
          collapsed && "md:w-[var(--theme-sidebar-collapsed-width)]",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sidebar-border bg-sidebar-active/40 px-4 md:bg-transparent",
            collapsed && "md:justify-center md:px-2"
          )}
        >
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <span
              data-sidebar-logo
              className="grid size-9 shrink-0 place-items-center rounded-[var(--radius-md)] bg-primary text-primary-contrast"
            >
              <Utensils size={18} aria-hidden />
            </span>
            {!collapsed ? (
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold tracking-tight text-sidebar-foreground">
                  {t("app.name")}
                </span>
                <span className="block text-micro font-semibold uppercase tracking-[var(--tracking-label-wide)] text-sidebar-muted">
                  {t("app.shell.tagline")}
                </span>
              </span>
            ) : null}
            {collapsed ? <span className="sr-only">{t("app.name")}</span> : null}
          </Link>
          <button
            type="button"
            className="ml-auto rounded-[var(--radius-md)] p-1.5 text-sidebar-muted transition-colors hover:bg-sidebar-active hover:text-sidebar-foreground md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label={t("common.actions.close")}
          >
            <X size={18} />
          </button>
        </div>

        <div
          className={cn(
            "shrink-0 border-b border-sidebar-border px-3 py-2",
            collapsed && "px-2"
          )}
        >
          <div
            className={cn("sidebar-workspace", collapsed && "sidebar-workspace--compact")}
            title={branchLabel}
          >
            <span className="live-dot" aria-hidden />
            {!collapsed ? (
              <>
                <span className="sr-only">{t("common.labels.branch")}:</span>
                <MapPin size={12} className="shrink-0 text-sidebar-muted" aria-hidden />
                <span className="min-w-0 truncate">{branchLabel}</span>
                <span className="sr-only">{t("common.states.online")}</span>
              </>
            ) : (
              <span className="sr-only">{branchLabel}</span>
            )}
          </div>
        </div>

        <nav
          className="min-h-0 flex-1 overflow-y-auto px-2 py-3"
          aria-label={t("app.shell.primaryNavigation")}
        >
          {navGroups.map((group) => {
            const GroupIcon = groupIcons[group.id] ?? LayoutDashboard;
            const groupOpen = expanded[group.id] !== false;
            return (
              <div
                key={group.id}
                className={cn(
                  "mb-3 md:mb-4",
                  !collapsed &&
                    "mt-3 border-t border-sidebar-border/60 pt-3 first:mt-0 first:border-t-0 first:pt-0"
                )}
              >
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={() =>
                      setExpanded((value) => ({ ...value, [group.id]: value[group.id] === false }))
                    }
                    className="nav-group__header"
                    aria-expanded={groupOpen}
                  >
                    <GroupIcon size={13} className="shrink-0 text-sidebar-muted" aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-left">{group.label}</span>
                    <span className="nav-group__count" aria-hidden>
                      {group.items.length}
                    </span>
                    <ChevronDown
                      size={14}
                      className={cn("shrink-0 transition-transform", !groupOpen && "-rotate-90")}
                      aria-hidden
                    />
                  </button>
                ) : (
                  <div className="mx-3 mb-2 h-px bg-sidebar-border" role="separator" />
                )}
                {!collapsed && !groupOpen ? null : (
                  <ul className="space-y-1">{group.items.map(renderNavItem)}</ul>
                )}
              </div>
            );
          })}
        </nav>

        <div className={cn("shrink-0 border-t border-sidebar-border p-3", collapsed && "md:px-2")}>
          <div className="user-card">
            <button
              type="button"
              onClick={handleLogout}
              className={cn("user-card__main", !collapsed && "pr-9", collapsed && "md:justify-center md:px-1.5")}
            >
              <span className="user-card__avatar">
                {(user?.name ?? "?")
                  .split(" ")
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </span>
              {!collapsed ? (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-sidebar-foreground">
                    {user?.name}
                  </span>
                  {user?.role ? <span className="user-card__role">{user.role}</span> : null}
                </span>
              ) : null}
              <span className="sr-only">{t("auth.signOut")}</span>
            </button>
            {!collapsed ? (
              <button
                type="button"
                onClick={handleLogout}
                aria-label={t("auth.signOut")}
                title={t("auth.signOut")}
                className="user-card__logout"
              >
                <LogOut size={14} aria-hidden />
              </button>
            ) : null}
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="topbar flex h-[var(--theme-header-height)] min-h-0 shrink-0 items-center gap-2 px-3 lg:px-6">
          <button
            type="button"
            className="btn-ghost size-11 shrink-0 px-0 md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label={t("app.shell.openNavigation")}
          >
            <Menu size={19} />
          </button>
          <button
            type="button"
            className="btn-ghost hidden size-11 shrink-0 px-0 md:inline-flex"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={t(collapsed ? "app.shell.expandSidebar" : "app.shell.collapseSidebar")}
          >
            {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
          </button>

          <nav
            aria-label={t("app.shell.breadcrumb")}
            className="topbar-breadcrumb hidden min-w-0 flex-1 rounded-[var(--radius-md)] border border-line/70 bg-surface/50 px-2.5 py-1.5 text-xs text-muted lg:flex"
          >
            <ol className="flex min-w-0 items-center gap-1.5">
              {breadcrumb.map((crumb, index) => {
                const last = index === breadcrumb.length - 1;
                return (
                  <li key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-1.5">
                    {index > 0 ? (
                      <ChevronRight size={12} className="topbar-breadcrumb__chevron shrink-0 text-subtle" aria-hidden />
                    ) : null}
                    {crumb.href && !last ? (
                      <Link
                        href={crumb.href}
                        className="truncate rounded-[var(--radius-sm)] outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        aria-current={last ? "page" : undefined}
                        className={cn("truncate", last && "font-semibold text-foreground")}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="topbar-actions ml-auto flex min-w-0 shrink-0 items-center gap-[var(--theme-header-action-gap)]">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="topbar-search hidden h-9 w-56 items-center gap-2 rounded-[var(--theme-header-search-radius)] border bg-[var(--theme-search-bg)] px-2.5 text-xs text-muted shadow-sm outline-none transition-[background-color,border-color,box-shadow] hover:bg-card hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary/20 xl:flex 2xl:w-64"
            >
              <span className="topbar-search__icon">
                <Search size={15} aria-hidden />
              </span>
              <span className="flex-1 truncate text-left">{t("common.actions.search")}</span>
              <span className="kbd">{shortcutHint}</span>
            </button>

            <div
              className="topbar-branch hidden items-center gap-2 rounded-[var(--radius-md)] border border-line bg-surface px-3 py-2 text-xs text-muted shadow-sm 2xl:flex"
              title={branchLabel}
            >
              <span className="live-dot" aria-hidden />
              <MapPin size={14} className="topbar-branch__icon shrink-0 text-muted" aria-hidden />
              <span className="max-w-32 truncate font-medium text-foreground">{branchLabel}</span>
            </div>

            <div className="hidden text-right text-xs text-muted 2xl:block">
              <span className="block truncate font-medium text-foreground">{currentLabel}</span>
              <span className="block tabular-nums">{formattedDate}</span>
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="btn-ghost size-11 shrink-0 px-0 xl:hidden"
              aria-label={t("common.actions.search")}
            >
              <Search size={18} />
            </button>

            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="btn-ghost hidden size-11 shrink-0 px-0 sm:inline-flex"
              aria-label={t("app.shell.quickActions")}
            >
              <Zap size={18} />
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              className="btn-ghost size-11 shrink-0 px-0"
              aria-label={t("app.shell.notifications")}
            >
              <Bell size={18} />
            </button>

            <ThemeToggle />
            <LocaleSwitcher className="hidden w-40 text-xs xl:flex" />
            <ThemeSwitcher className="hidden w-36 text-xs xl:flex" />
            <ThemeBuilderDrawer />

            <Dropdown placement="bottom-end">
              <DropdownTrigger
                aria-label={user?.name ?? t("app.name")}
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary outline-none transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-primary/20"
              >
                {(user?.name ?? "?").slice(0, 1).toUpperCase()}
              </DropdownTrigger>
              <DropdownContent label={user?.name ?? t("app.name")} className="w-56">
                <div className="border-b border-line px-2 pb-2">
                  <p className="truncate text-sm font-semibold">{user?.name}</p>
                  <p className="truncate text-xs text-muted">{user?.email}</p>
                </div>
                <div className="mt-2 flex gap-2 xl:hidden">
                  <LocaleSwitcher className="w-full text-xs" />
                  <ThemeSwitcher className="w-full text-xs" />
                </div>
                <div className="mt-2 xl:hidden">
                  <DropdownSeparator />
                </div>
                <DropdownItem
                  variant="danger"
                  icon={<LogOut size={14} aria-hidden />}
                  onSelect={handleLogout}
                >
                  {t("auth.signOut")}
                </DropdownItem>
              </DropdownContent>
            </Dropdown>
          </div>
        </header>

        <main
          id="main-content"
          className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain bg-background"
        >
          {children}
        </main>

        <nav
          aria-label={t("app.shell.mobileNavigation")}
          className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        >
          {[
            { href: "/", icon: House, label: t("nav.dashboard") },
            { href: "/pos", icon: Utensils, label: t("nav.pos") },
            { href: "/orders", icon: ClipboardList, label: t("nav.orders") },
            { href: "/reports", icon: BarChart3, label: t("nav.reports") },
          ].map(({ href, icon: Icon, label }) => {
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1 px-1 pt-2 text-micro font-semibold text-muted outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/30",
                  active && "text-primary",
                )}
              >
                <Icon size={20} aria-hidden />
                <span className="max-w-full truncate">{label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex min-h-16 flex-col items-center justify-center gap-1 px-1 pt-2 text-micro font-semibold text-muted outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <Menu size={20} aria-hidden />
            <span className="max-w-full truncate">{t("app.shell.more")}</span>
          </button>
        </nav>
      </div>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent closeLabel={t("common.actions.close")} className="max-w-xl p-0">
          <DialogHeader className="border-b border-line p-5 pr-12">
            <DialogTitle className="flex items-center gap-2 text-base">
              <Search size={16} aria-hidden />
              {t("common.actions.search")}
            </DialogTitle>
          </DialogHeader>
          <div className="p-5 pt-0">
            <input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("common.actions.search")}
              className="control-input w-full min-w-0 mt-4"
              aria-label={t("common.actions.search")}
            />
            <ul className="mt-3 max-h-80 space-y-1 overflow-y-auto">
              {searchResults.map((item, index) => {
                const Icon = item.icon;
                return (
                  <li key={`${item.key}-${item.to}-${index}`}>
                    <Link
                      href={item.to}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearch("");
                      }}
                      className="flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm transition-colors hover:bg-surface"
                    >
                      <Icon size={16} className="text-muted" aria-hidden />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
              {searchResults.length === 0 ? (
                <li className="px-3 py-6 text-center text-sm text-muted">
                  {t("app.shell.noMatchingScreens")}
                </li>
              ) : null}
            </ul>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={notificationsOpen} onOpenChange={setNotificationsOpen}>
        <DialogContent closeLabel={t("common.actions.close")} className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">{t("app.shell.notifications")}</DialogTitle>
          </DialogHeader>
          <div className="rounded-[var(--radius-md)] border border-line bg-surface p-6 text-center text-sm text-muted">
            {t("app.shell.allCaughtUp")}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={quickOpen} onOpenChange={setQuickOpen}>
        <DialogContent closeLabel={t("common.actions.close")} className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Command size={16} aria-hidden />
              {t("app.shell.quickActions")}
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {navItems
              .filter((item) => {
                const target = navTarget(item.to);
                return (
                  !target.hash &&
                  [
                    "/pos",
                    "/orders",
                    "/kitchen",
                    "/inventory",
                    "/reports",
                    "/staff",
                    "/reservations",
                    "/purchase-orders",
                    "/analytics",
                    "/waste",
                    "/branches",
                    "/business-settings",
                  ].includes(target.path)
                );
              })
              .map((item, index) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={`${item.key}-${item.to}-${index}`}
                    href={item.to}
                    onClick={() => setQuickOpen(false)}
                    className="flex items-center gap-2 rounded-[var(--radius-md)] border border-line px-3 py-3 text-sm font-medium transition-colors hover:bg-surface"
                  >
                    <Icon size={16} className="text-primary" aria-hidden />
                    {item.label}
                  </Link>
                );
              })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
