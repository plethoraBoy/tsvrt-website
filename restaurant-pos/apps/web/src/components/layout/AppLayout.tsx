"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  BarChart3,
  Bell,
  ChefHat,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  Command,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  Settings,
  Table2,
  Utensils,
  Users,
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
import { cn } from "@/lib/cn";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useAuthStore } from "@/store/authStore";
import {
  type BuiltInNavKey,
  safeInternalHref,
  useThemeBuilderStore,
} from "@/store/themeBuilderStore";

type NavKey = BuiltInNavKey | "custom-section";

type NavItem = {
  to: string;
  key: NavKey;
  icon: typeof LayoutDashboard;
  label: string;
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
      { to: "/", key: "dashboard", icon: LayoutDashboard },
      { to: "/pos", key: "pos", icon: Utensils },
      { to: "/orders", key: "orders", icon: ClipboardList },
      { to: "/kitchen", key: "kitchen", icon: ChefHat },
    ],
  },
  {
    id: "operations",
    labelKey: "app.groups.operations",
    items: [
      { to: "/menu", key: "menu", icon: Utensils },
      { to: "/tables", key: "tables", icon: Table2 },
      { to: "/inventory", key: "inventory", icon: Package },
    ],
  },
  {
    id: "business",
    labelKey: "app.groups.business",
    items: [
      { to: "/customers", key: "customers", icon: Users },
      { to: "/staff", key: "staff", icon: Users },
      { to: "/reports", key: "reports", icon: BarChart3 },
      { to: "/settings", key: "settings", icon: Settings },
    ],
  },
];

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
  const logout = useAuthStore((state) => state.logout);
  const router = useRouter();
  const pathname = usePathname();
  const now = useClock();
  const themeBuilderConfig = useThemeBuilderStore((state) => state.config);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    service: true,
    operations: true,
    business: true,
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const shortcutHint = useSyncExternalStore(subscribeNoop, getShortcutHint, getServerShortcutHint);

  const isActive = useCallback(
    (to: string) =>
      to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`),
    [pathname],
  );

  const navGroups = useMemo<NavGroup[]>(() => {
    const preferences = new Map(themeBuilderConfig.navigation.map((pref) => [pref.key, pref]));

    const groups = defaultNavGroups.map((group) => ({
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
        .filter((item) => item.visible)
        .sort((left, right) => left.order - right.order)
        .map((item) => ({
          to: item.to,
          key: item.key,
          icon: item.icon,
          label: item.label,
        })),
    }));

    const customItems: NavItem[] = themeBuilderConfig.sections
      .filter((section) => section.visible && section.showInNav)
      .map((section) => ({
        to: safeInternalHref(section.href) ?? `/#custom-${section.id}`,
        key: "custom-section",
        icon: LayoutDashboard,
        label: section.title.trim() || t("themeBuilder.sections.newTitle"),
      }));

    if (customItems.length > 0) {
      groups.push({
        id: "custom",
        label: t("themeBuilder.navigation.customGroup"),
        items: customItems,
      });
    }

    return groups;
  }, [t, themeBuilderConfig]);

  const navItems = useMemo(() => navGroups.flatMap((group) => group.items), [navGroups]);

  const currentLabel = useMemo(() => {
    const match = navItems.find((item) => isActive(item.to));
    return match ? match.label : t("nav.dashboard");
  }, [isActive, navItems, t]);

  const breadcrumb = useMemo(() => [currentLabel], [currentLabel]);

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
        className={cn("nav-link", active && "nav-link-active")}
        aria-current={active ? "page" : undefined}
      >
        <Icon size={18} className="shrink-0" aria-hidden />
        {!collapsed ? <span className="truncate">{item.label}</span> : null}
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
    <div className="app-shell flex h-screen overflow-hidden">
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
            "flex h-16 shrink-0 items-center border-b border-sidebar-border px-4",
            collapsed && "md:justify-center md:px-2"
          )}
        >
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={t("app.name")}>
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

        <nav
          className="min-h-0 flex-1 overflow-y-auto px-2 py-3"
          aria-label={t("app.shell.primaryNavigation")}
        >
          {navGroups.map((group) => (
            <div key={group.id} className="mb-4">
              {!collapsed ? (
                <button
                  type="button"
                  onClick={() =>
                    setExpanded((value) => ({ ...value, [group.id]: value[group.id] === false }))
                  }
                  className="flex w-full items-center justify-between px-3 pb-1.5 text-caption font-semibold uppercase tracking-[var(--tracking-label)] text-sidebar-muted transition-colors hover:text-sidebar-foreground"
                  aria-expanded={expanded[group.id] !== false}
                >
                  {group.label}
                  <ChevronDown
                    size={14}
                    className={cn(
                      "transition-transform",
                      expanded[group.id] === false && "-rotate-90"
                    )}
                    aria-hidden
                  />
                </button>
              ) : (
                <div className="mx-3 mb-2 h-px bg-sidebar-border" />
              )}
              {!collapsed && expanded[group.id] === false ? null : (
                <ul className="space-y-1">{group.items.map(renderNavItem)}</ul>
              )}
            </div>
          ))}
        </nav>

        <div className={cn("shrink-0 border-t border-sidebar-border p-3", collapsed && "md:px-2")}>
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              "flex w-full items-center gap-3 rounded-[var(--radius-md)] px-2 py-2 text-left transition-colors hover:bg-sidebar-active",
              collapsed && "md:justify-center"
            )}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-xs font-semibold text-sidebar-foreground">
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
                <span className="block truncate text-caption text-sidebar-muted">{user?.role}</span>
              </span>
            ) : null}
            {!collapsed ? <LogOut size={15} className="text-sidebar-muted" aria-hidden /> : null}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="topbar flex h-[var(--theme-header-height)] shrink-0 items-center gap-[var(--theme-header-action-gap)] px-4 lg:px-6">
          <button
            type="button"
            className="btn-ghost w-9 px-0 md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label={t("app.shell.openNavigation")}
          >
            <Menu size={19} />
          </button>
          <button
            type="button"
            className="btn-ghost hidden w-9 px-0 md:inline-flex"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={t(collapsed ? "app.shell.expandSidebar" : "app.shell.collapseSidebar")}
          >
            {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
          </button>

          <div className="hidden min-w-0 items-center gap-2 text-xs text-muted lg:flex">
            {breadcrumb.map((crumb, index) => (
              <span key={`${crumb}-${index}`} className="flex items-center gap-2">
                {index > 0 ? <span className="text-muted/60">/</span> : null}
                <span className={cn("truncate", index === breadcrumb.length - 1 && "font-semibold text-foreground")}>
                  {crumb}
                </span>
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="ml-auto hidden h-9 w-64 items-center gap-2 rounded-[var(--theme-header-search-radius)] border border-line bg-[var(--theme-search-bg)] px-3 text-xs text-muted transition-colors hover:bg-card lg:flex"
          >
            <Search size={15} aria-hidden />
            <span className="flex-1 text-left">{t("common.actions.search")}</span>
            <span className="kbd">{shortcutHint}</span>
          </button>

          <div className="hidden items-center gap-2 rounded-[var(--radius-md)] border border-line bg-surface px-3 py-2 text-xs text-muted xl:flex">
            <MapPin size={14} aria-hidden />
            <span className="max-w-32 truncate font-medium text-foreground">
              {user?.branchName ?? t("app.shell.mainBranch")}
            </span>
          </div>

          <div className="hidden text-right text-xs text-muted 2xl:block">
            <span className="block font-medium text-foreground">{currentLabel}</span>
            <span className="block tabular-nums">{formattedDate}</span>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="btn-ghost w-9 px-0 lg:hidden"
            aria-label={t("common.actions.search")}
          >
            <Search size={18} />
          </button>

          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            className="btn-ghost hidden w-9 px-0 sm:inline-flex"
            aria-label={t("app.shell.quickActions")}
          >
            <Zap size={18} />
          </button>

          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            className="btn-ghost w-9 px-0"
            aria-label={t("app.shell.notifications")}
          >
            <Bell size={18} />
          </button>

          <LocaleSwitcher className="control-input hidden w-auto text-xs sm:flex" />
          <ThemeSwitcher className="control-input hidden w-auto text-xs sm:flex" />
          <ThemeBuilderDrawer />

          <Dropdown placement="bottom-end">
            <DropdownTrigger
              aria-label={user?.name ?? t("app.name")}
              className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary outline-none transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-primary/20"
            >
              {(user?.name ?? "?").slice(0, 1).toUpperCase()}
            </DropdownTrigger>
            <DropdownContent label={user?.name ?? t("app.name")} className="w-56">
              <div className="border-b border-line px-2 pb-2">
                <p className="truncate text-sm font-semibold">{user?.name}</p>
                <p className="truncate text-xs text-muted">{user?.email}</p>
              </div>
              <div className="mt-2 flex gap-2 sm:hidden">
                <LocaleSwitcher className="control-input w-full text-xs" />
                <ThemeSwitcher className="control-input w-full text-xs" />
              </div>
              <div className="mt-2 sm:hidden">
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
        </header>

        <main className="min-h-0 flex-1 overflow-auto bg-background">{children}</main>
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
              className="control-input mt-4"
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
              .filter((item) => ["/pos", "/orders", "/inventory", "/reports"].includes(item.to))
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
