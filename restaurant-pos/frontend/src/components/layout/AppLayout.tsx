import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { useLocaleStore } from "../../store/localeStore";
import { useThemeStore } from "../../store/themeStore";
import type { Theme } from "../../store/themeStore";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Utensils,
  ClipboardList,
  ChefHat,
  Table2,
  Package,
  Users,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  UtensilsCrossed,
  ChevronDown,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";

const navItems = [
  { to: "/", icon: LayoutDashboard, key: "dashboard" },
  { to: "/pos", icon: Utensils, key: "pos" },
  { to: "/orders", icon: ClipboardList, key: "orders" },
  { to: "/kitchen", icon: ChefHat, key: "kitchen" },
  { to: "/menu", icon: Utensils, key: "menu" },
  { to: "/tables", icon: Table2, key: "tables" },
  { to: "/inventory", icon: Package, key: "inventory" },
  { to: "/customers", icon: Users, key: "customers" },
  { to: "/staff", icon: Users, key: "staff" },
  { to: "/reports", icon: BarChart3, key: "reports" },
  { to: "/settings", icon: Settings, key: "settings" },
];

const controlClass = "control-input h-9 px-2 text-xs";

export default function AppLayout() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const profileTriggerRef = useRef<HTMLButtonElement | null>(null);

  const activeKey = navItems.find((item) => item.to === pathname)?.key;
  const initials =
    user?.name
      ?.split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "POS";

  useEffect(() => {
    if (!profileOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
        profileTriggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  useEffect(() => {
    if (!profileOpen) return;
    const frame = window.requestAnimationFrame(() => profileMenuRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [profileOpen]);

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate("/login");
  };

  const onProfileMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      profileMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement as HTMLElement);

    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === "Tab") {
      setProfileOpen(false);
    }
  };

  return (
    <div className="flex h-screen bg-background text-foreground">
      {open && (
        <button
          type="button"
          aria-label={t("common.actions.close")}
          className="fixed inset-0 z-30 bg-overlay lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`${
          open ? "translate-x-0" : "-translate-x-full"
        } fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-card shadow-card transition-transform duration-200 ease-out lg:static lg:translate-x-0 lg:shadow-none`}
      >
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sidebar text-primary-contrast shadow-card">
            <UtensilsCrossed size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold tracking-tight text-primary">{t("app.name")}</div>
            <div className="truncate text-[11px] text-muted">{t("app.tagline", { defaultValue: "Fast, reliable counter service" })}</div>
          </div>
          <button
            type="button"
            className="btn-ghost btn-icon lg:hidden"
            onClick={() => setOpen(false)}
            aria-label={t("common.actions.close")}
          >
            <X size={18} />
          </button>
        </div>

        <nav aria-label={t("nav.dashboard", { defaultValue: "Navigation" })} className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-link${isActive ? " nav-link-active" : ""}`}
            >
              <item.icon size={18} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{t(`nav.${item.key}`)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-line px-4 py-3">
          <div className="relative" ref={profileRef}>
            {profileOpen && (
              <div
                id="profile-menu"
                ref={profileMenuRef}
                role="menu"
                aria-label={user?.name ?? t("app.name")}
                data-state="open"
                tabIndex={-1}
                onKeyDown={onProfileMenuKeyDown}
                className="dropdown__popover absolute bottom-full left-0 right-0 z-50 mb-2 outline-none"
              >
                <div className="dropdown__section border-b border-line px-2 pb-2">
                  <div className="flex items-center gap-2 px-1">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-light text-[11px] font-semibold text-primary">
                      {initials}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-foreground">{user?.name ?? "—"}</span>
                      <span className="block truncate text-[11px] text-muted">{user?.email ?? user?.role}</span>
                    </span>
                  </div>
                </div>
                <div className="mt-2 flex gap-2 px-1" role="group" aria-label={t("settings.description", { defaultValue: "Appearance and language" })}>
                  <select
                    value={locale}
                    onChange={(e) => setLocale(e.target.value as "en" | "ta")}
                    aria-label="Language"
                    className="control-input h-9 min-w-0 flex-1 px-2 text-[11px]"
                  >
                    <option value="en">English</option>
                    <option value="ta">தமிழ்</option>
                  </select>
                  <select
                    value={theme}
                    onChange={(e) => setTheme(e.target.value as Theme)}
                    aria-label="Theme"
                    className="control-input h-9 min-w-0 flex-1 px-2 text-[11px]"
                  >
                    <option value="modern">Modern</option>
                    <option value="tamil-heritage">Tamil Heritage</option>
                    <option value="vintage">Vintage</option>
                    <option value="classic">Classic</option>
                    <option value="dark">Dark</option>
                    <option value="light">Light</option>
                  </select>
                </div>
                <div className="dropdown__separator" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  data-variant="danger"
                  onClick={handleLogout}
                  className="dropdown__item"
                >
                  <LogOut size={14} aria-hidden="true" />
                  <span>{t("auth.signOut", { defaultValue: "Sign out" })}</span>
                </button>
              </div>
            )}

            <button
              type="button"
              ref={profileTriggerRef}
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              aria-controls={profileOpen ? "profile-menu" : undefined}
              data-state={profileOpen ? "open" : "closed"}
              onClick={() => setProfileOpen((value) => !value)}
              className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left outline-none transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-semibold text-primary">
                {initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-foreground">{user?.name ?? "—"}</span>
                <span className="block truncate text-[11px] capitalize text-muted">{user?.role}</span>
              </span>
              <ChevronDown
                size={14}
                aria-hidden="true"
                className={`shrink-0 text-muted transition-transform ${profileOpen ? "rotate-180" : ""}`}
              />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-card px-4 md:px-6">
          <button
            type="button"
            className="btn-ghost btn-icon lg:hidden"
            onClick={() => setOpen(true)}
            aria-label={t("common.actions.select", { defaultValue: "Open navigation" })}
          >
            <Menu size={20} />
          </button>

          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-foreground">
              {activeKey ? t(`nav.${activeKey}`) : t("app.name")}
            </div>
            <div className="hidden text-[11px] text-muted sm:block">
              {user?.branchName ?? t("app.tagline", { defaultValue: "Fast, reliable counter service" })}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as "en" | "ta")}
              aria-label="Language"
              className={`${controlClass} w-[5.5rem]`}
            >
              <option value="en">English</option>
              <option value="ta">தமிழ்</option>
            </select>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as Theme)}
              aria-label="Theme"
              className={`${controlClass} w-[7.5rem]`}
            >
              <option value="modern">Modern</option>
              <option value="tamil-heritage">Tamil Heritage</option>
              <option value="vintage">Vintage</option>
              <option value="classic">Classic</option>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-danger-soft btn-icon"
              aria-label={t("auth.signOut", { defaultValue: "Sign out" })}
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-y-auto p-4 md:p-6 xl:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
