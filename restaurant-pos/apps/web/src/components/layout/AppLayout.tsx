"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Command,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Search,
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
import NavSearchDialog from "@/components/layout/NavSearchDialog";
import NotificationCenterDialog from "@/components/layout/NotificationCenterDialog";
import ThemeSwitcher from "@/components/layout/ThemeSwitcher";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { cn } from "@/lib/cn";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useAuthStore } from "@/store/authStore";
import { usePermissions } from "@/hooks/usePermissions";
import { useHash } from "@/hooks/useHash";
import { useNavigationStore } from "@/store/navigationStore";
import { useThemeModeAuthority } from "@/store/themeStore";
import {
  type BuiltInNavKey,
  safeInternalHref,
  useThemeBuilderStore,
} from "@/store/themeBuilderStore";
import {
  findActiveNavEntry,
  isNavItemActive,
  mobilePrimaryNavIds,
  navTarget,
  navigationSections,
  type NavEntry,
  type NavKey,
  type NavSection,
} from "@/config/navigation";

type VisibleNavItem = NavEntry & {
  label: string;
  order: number;
  visible: boolean;
};

type VisibleNavSection = Omit<NavSection, "items"> & {
  label: string;
  items: VisibleNavItem[];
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
  const { can } = usePermissions();
  const logout = useAuthStore((state) => state.logout);
  const router = useRouter();
  const pathname = usePathname();
  const hash = useHash();
  const now = useClock();
  const { preference: themePreference, resolvedMode } = useThemeModeAuthority();
  const themeBuilderConfig = useThemeBuilderStore((state) => state.config);

  const hydrateNavigation = useNavigationStore((state) => state.hydrate);
  const navCollapsed = useNavigationStore((state) => state.collapsed);
  const expanded = useNavigationStore((state) => state.expanded);
  const layout = useNavigationStore((state) => state.layout);
  const mobileMode = useNavigationStore((state) => state.mobileMode);
  const surface = useNavigationStore((state) => state.surface);
  const setCollapsed = useNavigationStore((state) => state.setCollapsed);
  const toggleSection = useNavigationStore((state) => state.toggleSection);
  const recordVisit = useNavigationStore((state) => state.recordVisit);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const shortcutHint = useSyncExternalStore(subscribeNoop, getShortcutHint, getServerShortcutHint);

  // Layout presets own the collapsed state; the toggle remains available for
  // the standard/floating/topDropdown layouts.
  const collapsed =
    layout === "expanded" ? false : layout === "compact" ? true : navCollapsed;

  useEffect(() => {
    hydrateNavigation();
  }, [hydrateNavigation]);

  const visibleSections = useMemo<VisibleNavSection[]>(() => {
    const preferences = new Map(themeBuilderConfig.navigation.map((pref) => [pref.key, pref]));

    const sections: VisibleNavSection[] = navigationSections
      .map((section) => {
        const items: VisibleNavItem[] = section.items
          .map((item, index) => {
            const preference = preferences.get(item.id as BuiltInNavKey);
            const order = preference
              ? themeBuilderConfig.navigation.findIndex((entry) => entry.key === item.id)
              : index;
            return {
              ...item,
              label: preference?.label?.trim() || t(item.labelKey),
              order,
              visible: preference?.visible ?? true,
            };
          })
          .filter((item) => item.visible && can(item.permission))
          .sort((left, right) => left.order - right.order);

        return {
          id: section.id,
          labelKey: section.labelKey,
          icon: section.icon,
          label: t(section.labelKey),
          items,
        };
      })
      .filter((section) => section.items.length > 0);

    const customItems: VisibleNavItem[] = themeBuilderConfig.sections
      .filter((section) => section.visible && section.showInNav)
      .map((section, index) => ({
        id: `custom-section-${section.id}` as NavKey,
        labelKey: `custom.${section.id}`,
        icon: LayoutDashboard,
        to: safeInternalHref(section.href) ?? `/#custom-${section.id}`,
        label: section.title.trim() || t("themeBuilder.sections.newTitle"),
        order: 10_000 + index,
        visible: true,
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

  const navItems = useMemo(() => visibleSections.flatMap((section) => section.items), [visibleSections]);

  const activeEntry = useMemo(
    () => findActiveNavEntry(navItems, pathname, hash),
    [navItems, pathname, hash],
  );

  const activeSection = visibleSections.find((section) =>
    section.items.some((item) => item.id === activeEntry?.id),
  );

  useEffect(() => {
    if (activeEntry?.id) recordVisit(activeEntry.id);
  }, [activeEntry?.id, recordVisit]);

  const isActive = useCallback(
    (entry: NavEntry) => isNavItemActive(entry, pathname, hash),
    [pathname, hash],
  );

  const currentLabel = activeEntry?.label ?? t("nav.dashboard");
  const breadcrumb: Array<{ label: string; href?: string }> = [
    { label: t("app.shell.home"), href: "/" },
  ];
  if (activeSection && activeSection.label !== currentLabel) {
    breadcrumb.push({ label: activeSection.label });
  }
  breadcrumb.push({ label: currentLabel });
  const branchLabel = user?.branchName ?? t("app.shell.mainBranch");

  const mobileEntries = useMemo(
    () =>
      mobilePrimaryNavIds
        .map((id) => navItems.find((item) => item.id === id))
        .filter((entry): entry is VisibleNavItem => Boolean(entry?.to) && can(entry?.permission)),
    [navItems, can],
  );

  const quickEntries = useMemo(
    () =>
      navItems.filter((entry) => {
        if (!entry.to || !entry.quickAction) return false;
        const target = navTarget(entry.to ?? "");
        return !target.hash;
      }),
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

  const toggleCollapsed = () => {
    if (layout === "compact" || layout === "expanded") return;
    setCollapsed(!navCollapsed);
  };

  const renderNavItem = (item: VisibleNavItem) => {
    const Icon = item.icon;
    const active = isActive(item);
    const className = cn("nav-link py-3 md:py-2.5", active && "nav-link-active nav-link--active");
    const content = (
      <>
        <Icon size={18} className="shrink-0" aria-hidden />
        {!collapsed ? <span className="min-w-0 flex-1 truncate">{item.label}</span> : null}
        {active ? <span className="nav-link__dot" aria-hidden /> : null}
        {collapsed && active ? <span className="sr-only">{item.label}</span> : null}
      </>
    );

    const control =
      item.action === "notifications" ? (
        <button
          type="button"
          className={className}
          data-active={active ? "true" : undefined}
          onClick={() => {
            setSearchOpen(false);
            setNotificationsOpen(true);
            setMobileOpen(false);
          }}
        >
          {content}
        </button>
      ) : (
        <Link
          href={item.to ?? "/"}
          onClick={() => {
            setMobileOpen(false);
            if (item.id) recordVisit(item.id);
          }}
          className={className}
          data-active={active ? "true" : undefined}
          aria-current={active ? "page" : undefined}
          data-nav-entry={item.id}
          data-testid={item.id === "themeDesigner" ? "theme-nav-entry" : undefined}
        >
          {content}
        </Link>
      );

    return (
      <li key={`${item.id}-${item.to ?? item.action ?? "action"}`}>
        {collapsed ? (
          <Tooltip content={item.label} side="right">
            {control}
          </Tooltip>
        ) : (
          control
        )}
      </li>
    );
  };

  return (
    <div
      className={cn(
        "app-shell flex min-h-0 overflow-hidden",
        `app-shell--${layout}`,
        `app-shell--nav-${surface}`,
      )}
      data-nav-layout={layout}
      data-mobile-nav={mobileMode}
      data-nav-surface={surface}
      data-theme-preference={themePreference}
      data-theme-mode={resolvedMode}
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
              <Zap size={18} aria-hidden />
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
            collapsed && "px-2",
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
          {visibleSections.map((section) => {
            const GroupIcon = section.icon ?? LayoutDashboard;
            const groupOpen = expanded[section.id] !== false;
            return (
              <div
                key={section.id}
                className={cn(
                  "mb-3 md:mb-4",
                  !collapsed &&
                    "mt-3 border-t border-sidebar-border/60 pt-3 first:mt-0 first:border-t-0 first:pt-0",
                )}
              >
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    className="nav-group__header"
                    aria-expanded={groupOpen}
                  >
                    <GroupIcon size={13} className="shrink-0 text-sidebar-muted" aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-left">{section.label}</span>
                    <span className="nav-group__count" aria-hidden>
                      {section.items.length}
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
                  <ul className="space-y-1">{section.items.map(renderNavItem)}</ul>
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
            onClick={toggleCollapsed}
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
                      <ChevronRight
                        size={12}
                        className="topbar-breadcrumb__chevron shrink-0 text-subtle"
                        aria-hidden
                      />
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
          className="app-main min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain bg-background"
        >
          {children}
        </main>

        {mobileMode === "bottom" ? (
          <nav
            aria-label={t("app.shell.mobileNavigation")}
            className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
            style={{
              gridTemplateColumns: `repeat(${mobileEntries.length + 1}, minmax(0, 1fr))`,
            }}
          >
            {mobileEntries.map((entry) => {
              const Icon = entry.icon;
              const active = isActive(entry);
              return (
                <Link
                  key={entry.id}
                  href={entry.to ?? "/"}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex min-h-16 flex-col items-center justify-center gap-1 px-1 pt-2 text-micro font-semibold text-muted outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/30",
                    active && "text-primary",
                  )}
                >
                  <Icon size={20} aria-hidden />
                  <span className="max-w-full truncate">{entry.label}</span>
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
        ) : null}
      </div>

      <NavSearchDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        sections={visibleSections}
        can={can}
        onOpenNotifications={() => {
          setSearchOpen(false);
          setNotificationsOpen(true);
        }}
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
          <div className="grid grid-cols-2 gap-2">
            {quickEntries.map((entry) => {
              const Icon = entry.icon;
              return (
                <Link
                  key={entry.id}
                  href={entry.to ?? "/"}
                  onClick={() => setQuickOpen(false)}
                  className="flex min-w-0 items-center gap-2 rounded-[var(--radius-md)] border border-line px-3 py-3 text-sm font-medium transition-colors hover:bg-surface"
                >
                  <Icon size={16} className="shrink-0 text-primary" aria-hidden />
                  <span className="truncate">{entry.label}</span>
                </Link>
              );
            })}
            {quickEntries.length === 0 ? (
              <p className="col-span-full py-4 text-center text-sm text-muted">
                {t("app.shell.noMatchingScreens")}
              </p>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
