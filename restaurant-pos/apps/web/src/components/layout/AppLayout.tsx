"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { PERMISSIONS } from "@restaurant-pos/shared";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Command,
  House,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelsTopLeft,
  Pin,
  Search,
  Star,
  Utensils,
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
} from "@restaurant-pos/ui";
import LocaleSwitcher from "@/components/layout/LocaleSwitcher";
import ThemeSwitcher from "@/components/layout/ThemeSwitcher";
import ThemeToggle from "@/components/layout/ThemeToggle";
import BranchSelector from "@/components/layout/BranchSelector";
import ConnectivityBadge from "@/components/layout/ConnectivityBadge";
import NavSearchDialog from "@/components/layout/NavSearchDialog";
import NotificationCenterDialog from "@/components/layout/NotificationCenterDialog";
import { builderOptionLabel } from "@/components/settings/themeBuilderLabels";
import { cn } from "@/lib/cn";
import api from "@/lib/api";
import type { BranchRecord } from "@/components/business/types";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useAuthStore } from "@/store/authStore";
import { usePermissions } from "@/hooks/usePermissions";
import { useHash } from "@/hooks/useHash";
import { useNotificationCenter } from "@/hooks/useNotificationCenter";
import {
  MOBILE_NAV_MODES,
  NAV_LAYOUTS,
  useNavigationStore,
  type MobileNavMode,
  type NavLayout,
} from "@/store/navigationStore";
import {
  findActiveNavEntry,
  isNavItemActive,
  mobilePrimaryNavIds,
  navigationSections,
  navTarget,
  type NavEntry,
  type NavSection,
} from "@/config/navigation";
import {
  type BuiltInNavKey,
  safeInternalHref,
  useThemeBuilderStore,
} from "@/store/themeBuilderStore";

type ResolvedItem = NavEntry & {
  label: string;
  visible: boolean;
  order: number;
};

type ResolvedSection = NavSection & {
  label: string;
  items: ResolvedItem[];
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
    () => 0,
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
  const { can, isSuperAdmin } = usePermissions();
  const logout = useAuthStore((state) => state.logout);
  const router = useRouter();
  const pathname = usePathname();
  const hash = useHash();
  const now = useClock();
  const themeBuilderConfig = useThemeBuilderStore((state) => state.config);

  // Persisted shell preferences. Permissions still come from the server-backed
  // auth store; these values only change how the shell is arranged.
  const hydrated = useNavigationStore((state) => state.hydrated);
  const storedCollapsed = useNavigationStore((state) => state.collapsed);
  const expanded = useNavigationStore((state) => state.expanded);
  const layout = useNavigationStore((state) => state.layout);
  const mobileMode = useNavigationStore((state) => state.mobileMode);
  const navSurface = useNavigationStore((state) => state.surface);
  const favorites = useNavigationStore((state) => state.favorites);
  const pinned = useNavigationStore((state) => state.pinned);
  const recent = useNavigationStore((state) => state.recent);
  const hydrateNavigation = useNavigationStore((state) => state.hydrate);
  const setStoredCollapsed = useNavigationStore((state) => state.setCollapsed);
  const toggleSection = useNavigationStore((state) => state.toggleSection);
  const setLayout = useNavigationStore((state) => state.setLayout);
  const setMobileMode = useNavigationStore((state) => state.setMobileMode);
  const toggleFavorite = useNavigationStore((state) => state.toggleFavorite);
  const togglePinned = useNavigationStore((state) => state.togglePinned);
  const recordVisit = useNavigationStore((state) => state.recordVisit);

  const collapsed = hydrated && (layout === "compact" || storedCollapsed);
  const topNav = layout === "horizontal" || layout === "topDropdown";
  const sidebarVisible = !topNav;

  // The brand and branch context come from the active business configuration.
  // Each request is permission-gated; users without access keep the translated
  // product name instead of seeing an error in the shell.
  const canViewSettings = isSuperAdmin || can(PERMISSIONS.settings.view) || can(PERMISSIONS.settings.manage);
  const canViewBranches =
    isSuperAdmin || can(PERMISSIONS.branches.view) || can(PERMISSIONS.branches.manage);
  const restaurantNameQuery = useQuery({
    queryKey: ["shell", "restaurantName"],
    queryFn: async () => {
      const { data } = await api.get<{ key: string; value: unknown }>(
        "/settings?key=restaurant_name",
      );
      return typeof data?.value === "string" && data.value.trim() ? data.value.trim() : undefined;
    },
    enabled: canViewSettings,
    retry: false,
    staleTime: 300_000,
  });
  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: async () => (await api.get<BranchRecord[]>("/branches")).data,
    enabled: canViewBranches,
    staleTime: 60_000,
  });
  const activeBranch = useMemo(
    () => (branchesQuery.data ?? []).find((branch) => branch.id === user?.branchId),
    [branchesQuery.data, user?.branchId],
  );
  const businessName =
    restaurantNameQuery.data ?? activeBranch?.restaurant?.name ?? t("app.name");

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const shortcutHint = useSyncExternalStore(subscribeNoop, getShortcutHint, getServerShortcutHint);
  const notificationCenter = useNotificationCenter(can);
  const { unreadCount } = notificationCenter;

  const isActive = useCallback(
    (entry: NavEntry) => {
      if (!entry.to) return false;
      return isNavItemActive(entry, pathname, hash);
    },
    [pathname, hash],
  );

  const navSections = useMemo<ResolvedSection[]>(() => {
    const preferences = new Map(themeBuilderConfig.navigation.map((pref) => [pref.key, pref]));

    const sections: ResolvedSection[] = navigationSections
      .map((section, sectionIndex) => ({
        id: section.id,
        labelKey: section.labelKey,
        icon: section.icon,
        label: t(section.labelKey),
        items: section.items
          .map((item, index) => {
            const preference = preferences.get(item.id as BuiltInNavKey);
            const configuredOrder = themeBuilderConfig.navigation.findIndex(
              (entry) => entry.key === item.id,
            );
            return {
              ...item,
              label: preference?.label?.trim() || t(item.labelKey),
              visible: preference?.visible ?? true,
              order: configuredOrder >= 0 ? configuredOrder : index + 1000 + sectionIndex * 100,
            };
          })
          .filter((item) => item.visible && can(item.permission))
          .sort((left, right) => left.order - right.order),
      }))
      .filter((section) => section.items.length > 0);

    const customItems: ResolvedItem[] = themeBuilderConfig.sections
      .filter((section) => section.visible && section.showInNav)
      .map((section, index) => ({
        id: `custom-section-${section.id}`,
        labelKey: "themeBuilder.sections.newTitle",
        icon: LayoutDashboard,
        to: safeInternalHref(section.href) ?? `/#custom-${section.id}`,
        label: section.title.trim() || t("themeBuilder.sections.newTitle"),
        permission: undefined,
        visible: true,
        order: 10_000 + index,
      }));

    if (customItems.length > 0) {
      sections.push({
        id: "custom",
        labelKey: "themeBuilder.navigation.customGroup",
        icon: LayoutDashboard,
        label: t("themeBuilder.navigation.customGroup"),
        items: customItems,
      });
    }

    return sections;
  }, [t, themeBuilderConfig, can]);

  const navItems = useMemo(() => navSections.flatMap((section) => section.items), [navSections]);

  const resolveSavedItems = useCallback(
    (ids: readonly string[]) =>
      ids
        .map((id) => navItems.find((item) => item.id === id && item.to))
        .filter((item): item is ResolvedItem => Boolean(item)),
    [navItems],
  );

  const pinnedItems = useMemo(() => resolveSavedItems(pinned), [pinned, resolveSavedItems]);
  const favoriteItems = useMemo(() => resolveSavedItems(favorites), [favorites, resolveSavedItems]);
  const recentItems = useMemo(() => resolveSavedItems(recent), [recent, resolveSavedItems]);

  const currentLabel = useMemo(() => {
    const match = findActiveNavEntry(navItems, pathname, hash);
    return match?.label ?? t("nav.dashboard");
  }, [hash, navItems, pathname, t]);

  const breadcrumb = useMemo(
    () => [businessName, currentLabel],
    [businessName, currentLabel],
  );

  const mobileItems = useMemo(() => {
    const primary = mobilePrimaryNavIds
      .map((id) => navItems.find((item) => item.id === id))
      .filter((item): item is ResolvedItem => Boolean(item));
    const fillers = navItems.filter(
      (item) =>
        !item.action &&
        item.to &&
        !navTarget(item.to).hash &&
        !primary.some((primaryItem) => primaryItem.id === item.id),
    );
    return [...primary, ...fillers].slice(0, 4);
  }, [navItems]);

  const quickActions = useMemo(
    () => navItems.filter((item) => item.quickAction && item.to && !navTarget(item.to).hash),
    [navItems],
  );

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
    hydrateNavigation();
  }, [hydrateNavigation]);

  useEffect(() => {
    if (!hydrated) return;
    const match = findActiveNavEntry(navItems, pathname, hash);
    if (match?.to) recordVisit(match.id);
  }, [hydrated, navItems, pathname, hash, recordVisit]);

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

  const personalButton = (
    item: ResolvedItem,
    kind: "favorite" | "pin",
    active: boolean,
  ) => {
    const labelKey =
      kind === "favorite"
        ? active
          ? "app.shell.removeFavorite"
          : "app.shell.addFavorite"
        : active
          ? "app.shell.unpinPage"
          : "app.shell.pinPage";
    const Icon = kind === "favorite" ? Star : Pin;
    return (
      <button
        type="button"
        aria-label={t(labelKey)}
        title={t(labelKey)}
        aria-pressed={active}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (kind === "favorite") toggleFavorite(item.id);
          else togglePinned(item.id);
        }}
        className={cn(
          "grid size-6 shrink-0 place-items-center rounded-[var(--radius-sm)] text-sidebar-muted outline-none transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-primary-readable",
          active && "text-primary-readable",
        )}
      >
        <Icon size={14} fill={active ? "currentColor" : "none"} aria-hidden />
      </button>
    );
  };

  const renderNavItem = (item: ResolvedItem) => {
    const Icon = item.icon;
    const active = isActive(item);
    const isFavorite = favorites.includes(item.id);
    const isPinned = pinned.includes(item.id);
    const classes = cn(
      "nav-link min-w-0 w-full py-2 md:py-1.5",
      collapsed && "md:justify-center md:px-2",
      active && "nav-link-active nav-link--active",
    );
    const link = item.action === "notifications" ? (
      <button
        type="button"
        onClick={() => {
          setNotificationsOpen(true);
          setMobileOpen(false);
        }}
        className={classes}
        data-active={active ? "true" : undefined}
        aria-current={active ? "page" : undefined}
      >
        <Icon size={18} className="shrink-0" aria-hidden />
        {!collapsed ? <span className="min-w-0 flex-1 truncate">{item.label}</span> : null}
        {collapsed ? <span className="sr-only">{item.label}</span> : null}
      </button>
    ) : (
      <Link
        href={item.to ?? "/"}
        onClick={() => setMobileOpen(false)}
        className={classes}
        data-active={active ? "true" : undefined}
        aria-current={active ? "page" : undefined}
      >
        <Icon size={18} className="shrink-0" aria-hidden />
        {!collapsed ? <span className="min-w-0 flex-1 truncate">{item.label}</span> : null}
        {active ? <span className="nav-link__dot" aria-hidden /> : null}
        {collapsed ? <span className="sr-only">{item.label}</span> : null}
      </Link>
    );

    const actions = !collapsed && !item.action && item.to ? (
      <span className="nav-item-actions flex shrink-0 items-center gap-0.5 ps-0.5">
        {personalButton(item, "favorite", isFavorite)}
        {personalButton(item, "pin", isPinned)}
      </span>
    ) : null;

    return (
      <li key={`${item.id}-${item.to ?? item.action}`} className="nav-item-row min-w-0">
        <div className="flex min-w-0 items-center">
          {link}
          {actions}
        </div>
      </li>
    );
  };

  const renderSavedLink = (item: ResolvedItem) => {
    const Icon = item.icon;
    return (
      <Link
        key={`saved-${item.id}`}
        href={item.to ?? "/"}
        onClick={() => {
          setQuickOpen(false);
          setMobileOpen(false);
        }}
        className="flex min-w-0 items-center gap-2 rounded-[var(--radius-md)] px-2.5 py-2 text-sm font-medium text-sidebar-muted outline-none transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-primary-readable"
      >
        <Icon size={15} className="shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
      </Link>
    );
  };

  const savedSidebarGroups = [
    { label: t("app.shell.pinned"), items: pinnedItems },
    { label: t("app.shell.favorites"), items: favoriteItems },
    { label: t("app.shell.recent"), items: recentItems },
  ].filter((group) => group.items.length > 0);

  return (
    <div
      className="app-shell flex h-screen overflow-hidden"
      data-nav-layout={layout}
      data-mobile-nav={mobileMode}
      data-nav-surface={navSurface}
      data-collapsed={collapsed ? "true" : "false"}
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
          layout === "expanded" && "md:w-[calc(var(--theme-sidebar-width)+var(--layout-sidebar-expanded-offset))]",
          layout === "floating" &&
            "md:inset-y-3 md:left-3 md:rounded-[var(--radius-lg)] md:border md:shadow-lift",
          !sidebarVisible && "md:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sidebar-border bg-sidebar-active/40 px-4 md:bg-transparent",
            collapsed && "md:justify-center md:px-2",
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
                  {businessName}
                </span>
                <span className="block text-micro font-semibold uppercase tracking-[var(--tracking-label-wide)] text-sidebar-muted">
                  {t("app.shell.tagline")}
                </span>
              </span>
            ) : (
              <span className="sr-only">{businessName}</span>
            )}
          </Link>
          <button
            type="button"
            className="ml-auto rounded-[var(--radius-md)] p-1.5 text-sidebar-muted outline-none transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-primary-readable md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label={t("common.actions.close")}
          >
            <X size={18} />
          </button>
        </div>

        <div
          className={cn(
            "shrink-0 border-b border-sidebar-border px-3 py-2",
            collapsed && "px-2",
          )}
        >
          <BranchSelector collapsed={collapsed} />
        </div>

        <nav
          className="min-h-0 flex-1 overflow-y-auto px-2 py-2"
          aria-label={t("app.shell.primaryNavigation")}
        >
          {!collapsed && savedSidebarGroups.length > 0 ? (
            <div className="mb-2 rounded-[var(--radius-md)] border border-sidebar-border bg-sidebar-active/30 p-1.5">
              <p className="nav-group__header cursor-default py-1">
                <Star size={13} className="shrink-0 text-sidebar-muted" aria-hidden />
                <span className="min-w-0 flex-1 text-left">{t("app.shell.savedPages")}</span>
              </p>
              {savedSidebarGroups.map((group) => (
                <div key={group.label} className="mt-1">
                  <p className="px-2 text-micro font-semibold uppercase tracking-[var(--tracking-label)] text-sidebar-muted">
                    {group.label}
                  </p>
                  <div className="mt-0.5 space-y-0.5">
                    {group.items.slice(0, 4).map(renderSavedLink)}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {navSections.map((section) => {
            const SectionIcon = section.icon;
            const sectionOpen = expanded[section.id] !== false;
            return (
              <div
                key={section.id}
                className={cn(
                  "mb-1 md:mb-1.5",
                  !collapsed &&
                    "mt-1.5 border-t border-sidebar-border/60 pt-1.5 first:mt-0 first:border-t-0 first:pt-0",
                )}
              >
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    className="nav-group__header py-1.5"
                    aria-expanded={sectionOpen}
                  >
                    <SectionIcon size={13} className="shrink-0 text-sidebar-muted" aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-left">{section.label}</span>
                    <span className="nav-group__count" aria-hidden>
                      {section.items.length}
                    </span>
                    <ChevronDown
                      size={14}
                      className={cn("shrink-0 transition-transform", !sectionOpen && "-rotate-90")}
                      aria-hidden
                    />
                  </button>
                ) : (
                  <div className="mx-3 mb-1 h-px bg-sidebar-border" role="separator" />
                )}
                {!collapsed && !sectionOpen ? null : (
                  <ul className="space-y-0.5">{section.items.map(renderNavItem)}</ul>
                )}
              </div>
            );
          })}
        </nav>

        <div className={cn("shrink-0 border-t border-sidebar-border p-2", collapsed && "md:px-2")}>
          <div className="user-card">
            <button
              type="button"
              onClick={handleLogout}
              className={cn(
                "user-card__main",
                !collapsed && "pr-9",
                collapsed && "md:justify-center md:px-1.5",
              )}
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
        <header className="topbar flex h-[var(--theme-header-height)] shrink-0 items-center gap-[var(--theme-header-action-gap)] px-4 lg:px-6">
          <button
            type="button"
            className="btn-ghost h-11 w-11 px-0 md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label={t("app.shell.openNavigation")}
          >
            <Menu size={19} />
          </button>
          {!topNav ? (
            <button
              type="button"
              className="btn-ghost hidden h-11 w-11 shrink-0 px-0 md:inline-flex"
              onClick={() =>
                layout === "compact" ? setLayout("standard") : setStoredCollapsed(!storedCollapsed)
              }
              aria-label={t(collapsed ? "app.shell.expandSidebar" : "app.shell.collapseSidebar")}
            >
              {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
            </button>
          ) : null}

          <Dropdown placement="bottom-end">
            <DropdownTrigger
              aria-label={t("app.shell.navigationLayout")}
              title={t("app.shell.navigationLayout")}
              className="btn-ghost hidden h-11 w-11 shrink-0 px-0 md:inline-flex"
            >
              <PanelsTopLeft size={18} aria-hidden />
            </DropdownTrigger>
            <DropdownContent label={t("app.shell.navigationLayout")} className="w-60">
              <p className="px-2 py-1 text-micro font-semibold uppercase tracking-[var(--tracking-label)] text-muted">
                {t("app.shell.desktopLayout")}
              </p>
              {NAV_LAYOUTS.map((value: NavLayout) => (
                <DropdownItem
                  key={value}
                  onSelect={() => setLayout(value)}
                  className={cn(layout === value && "bg-sidebar-active text-sidebar-foreground")}
                >
                  {builderOptionLabel(locale, value)}
                </DropdownItem>
              ))}
              <DropdownSeparator />
              <p className="px-2 py-1 text-micro font-semibold uppercase tracking-[var(--tracking-label)] text-muted">
                {t("app.shell.mobileNavigation")}
              </p>
              {MOBILE_NAV_MODES.map((value: MobileNavMode) => (
                <DropdownItem
                  key={value}
                  onSelect={() => setMobileMode(value)}
                  className={cn(mobileMode === value && "bg-sidebar-active text-sidebar-foreground")}
                >
                  {builderOptionLabel(locale, value)}
                </DropdownItem>
              ))}
            </DropdownContent>
          </Dropdown>

          <div className="topbar-breadcrumb hidden min-w-0 items-center gap-2 rounded-[var(--radius-md)] border border-line/70 bg-surface/50 px-2.5 py-1.5 text-xs text-muted lg:flex">
            <House size={14} className="topbar-breadcrumb__home shrink-0 text-muted" aria-hidden />
            {breadcrumb.map((crumb, index) => (
              <span key={`${crumb}-${index}`} className="flex min-w-0 items-center gap-2">
                {index > 0 ? (
                  <span className="text-subtle" aria-hidden>
                    /
                  </span>
                ) : (
                  <ChevronRight
                    size={12}
                    className="topbar-breadcrumb__chevron shrink-0 text-subtle"
                    aria-hidden
                  />
                )}
                <span
                  className={cn(
                    "truncate",
                    index === breadcrumb.length - 1 && "font-semibold text-foreground",
                  )}
                >
                  {crumb}
                </span>
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="topbar-search ms-auto hidden h-9 w-64 items-center gap-2 rounded-[var(--theme-header-search-radius)] border bg-[var(--theme-search-bg)] px-2.5 text-xs text-muted shadow-sm outline-none transition-[background-color,border-color,box-shadow] hover:bg-card hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary-readable lg:flex"
          >
            <span className="topbar-search__icon">
              <Search size={15} aria-hidden />
            </span>
            <span className="flex-1 text-left">{t("common.actions.search")}</span>
            <span className="kbd">{shortcutHint}</span>
          </button>

          <ConnectivityBadge showLabel={false} className="hidden lg:inline-flex" />
          <BranchSelector compact collapsed className="hidden xl:flex" />

          <div className="hidden text-right text-xs text-muted 2xl:block">
            <span className="block font-medium text-foreground">{currentLabel}</span>
            <span className="block tabular-nums">{formattedDate}</span>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="btn-ghost h-11 w-11 shrink-0 px-0 lg:hidden"
            aria-label={t("common.actions.search")}
          >
            <Search size={18} />
          </button>

          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            className="btn-ghost hidden h-11 w-11 shrink-0 px-0 sm:inline-flex"
            aria-label={t("app.shell.quickActions")}
          >
            <Zap size={18} />
          </button>

          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            className="btn-ghost relative h-11 w-11 shrink-0 px-0"
            aria-label={t("app.shell.notifications")}
          >
            <Bell size={18} />
            {unreadCount > 0 ? (
              <span className="absolute right-0.5 top-0.5 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-micro font-bold leading-4 text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </button>

          <ThemeToggle />
          <LocaleSwitcher className="control-input hidden w-auto min-w-0 text-xs sm:flex" />
          <ThemeSwitcher className="control-input hidden w-auto min-w-0 text-xs sm:flex" />
          <Dropdown placement="bottom-end">
            <DropdownTrigger
              aria-label={user?.name ?? t("app.name")}
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary outline-none transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-primary-readable"
            >
              {(user?.name ?? "?").slice(0, 1).toUpperCase()}
            </DropdownTrigger>
            <DropdownContent label={user?.name ?? t("app.name")} className="w-56">
              <div className="border-b border-line px-2 pb-2">
                <p className="truncate text-sm font-semibold">{user?.name}</p>
                <p className="truncate text-xs text-muted">{user?.email}</p>
              </div>
              <div className="mt-2 flex gap-2 sm:hidden">
                <LocaleSwitcher className="w-full min-w-0 text-xs" />
                <ThemeSwitcher className="w-full min-w-0 text-xs" />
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

        {topNav ? (
          <nav
            aria-label={t("app.shell.primaryNavigation")}
            className="topbar flex min-h-12 shrink-0 items-center gap-1 overflow-x-auto border-b border-line bg-card px-4 lg:px-6"
          >
            {layout === "horizontal" ? (
              navItems
                .filter((item) => item.to && !item.action)
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={`top-${item.id}`}
                      href={item.to ?? "/"}
                      className={cn(
                        "nav-link shrink-0 gap-2 py-1.5 text-xs",
                        isActive(item) && "nav-link-active nav-link--active",
                      )}
                      aria-current={isActive(item) ? "page" : undefined}
                    >
                      <Icon size={14} aria-hidden />
                      <span className="whitespace-nowrap">{item.label}</span>
                    </Link>
                  );
                })
            ) : (
              navSections.map((section) => {
                const SectionIcon = section.icon;
                return (
                  <Dropdown key={`top-group-${section.id}`} placement="bottom-end">
                    <DropdownTrigger className="chip h-8 shrink-0 px-2.5 py-1 text-xs">
                      <SectionIcon size={13} aria-hidden />
                      <span className="whitespace-nowrap">{section.label}</span>
                    </DropdownTrigger>
                    <DropdownContent label={section.label}>
                      {section.items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <DropdownItem
                            key={`top-item-${item.id}`}
                            icon={<Icon size={14} aria-hidden />}
                            onSelect={() => {
                              if (item.action === "notifications") {
                                setNotificationsOpen(true);
                                return;
                              }
                              if (item.to) router.push(item.to);
                            }}
                          >
                            {(item as ResolvedItem).label}
                          </DropdownItem>
                        );
                      })}
                    </DropdownContent>
                  </Dropdown>
                );
              })
            )}
          </nav>
        ) : null}

        <main className="app-main min-h-0 flex-1 overflow-auto bg-background">{children}</main>

        {mobileMode === "bottom" ? (
          <nav
            aria-label={t("app.shell.mobileNavigation")}
            className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
            style={{ gridTemplateColumns: `repeat(${mobileItems.length + 1}, minmax(0, 1fr))` }}
          >
            {mobileItems.map((item) => {
              const Icon = item.icon;
              const active = item.to ? isActive(item) : false;
              return (
                <Link
                  key={item.id}
                  href={item.to ?? "/"}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex min-h-16 flex-col items-center justify-center gap-1 px-1 pt-2 text-caption font-semibold text-muted outline-none transition-colors hover:bg-surface hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary-readable",
                    active &&
                      "bg-primary/10 text-primary-readable hover:bg-primary/15 hover:text-primary-readable",
                  )}
                >
                  <Icon size={20} aria-hidden />
                  <span className="max-w-full truncate">{item.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex min-h-16 flex-col items-center justify-center gap-1 px-1 pt-2 text-caption font-semibold text-muted outline-none transition-colors hover:bg-surface hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary-readable"
            >
              <Menu size={20} aria-hidden />
              <span className="max-w-full truncate">{t("app.shell.more")}</span>
            </button>
          </nav>
        ) : null}
      </div>

      <NavSearchDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        sections={navSections}
        can={can}
        onOpenNotifications={() => setNotificationsOpen(true)}
      />

      <NotificationCenterDialog
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        can={can}
      />

      <Dialog open={quickOpen} onOpenChange={setQuickOpen}>
        <DialogContent closeLabel={t("common.actions.close")} className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Command size={16} aria-hidden />
              {t("app.shell.quickActions")}
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-[var(--layout-nav-results-max-height)] space-y-4 overflow-y-auto">
            <section>
              <p className="nav-group__header cursor-default py-1">
                <Zap size={13} className="shrink-0 text-sidebar-muted" aria-hidden />
                <span className="min-w-0 flex-1 text-left">{t("app.shell.quickActions")}</span>
              </p>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {quickActions.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={`quick-${item.id}`}
                      href={item.to ?? "/"}
                      onClick={() => setQuickOpen(false)}
                      className="flex items-center gap-2 rounded-[var(--radius-md)] border border-line px-3 py-3 text-sm font-medium transition-colors hover:bg-surface"
                    >
                      <Icon size={16} className="text-primary" aria-hidden />
                      <span className="min-w-0 truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </section>

            {[
              { label: t("app.shell.pinned"), items: pinnedItems },
              { label: t("app.shell.favorites"), items: favoriteItems },
              { label: t("app.shell.recent"), items: recentItems },
            ].map((group) => (
              <section key={group.label}>
                <p className="nav-group__header cursor-default py-1">{group.label}</p>
                <div className="mt-1 space-y-0.5">
                  {group.items.length > 0 ? (
                    group.items.map(renderSavedLink)
                  ) : (
                    <p className="px-2.5 py-1.5 text-xs text-muted">
                      {t("app.shell.noSavedPages")}
                    </p>
                  )}
                </div>
              </section>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
