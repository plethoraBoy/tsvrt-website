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
} from "lucide-react";
import { useState } from "react";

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

const controlClass =
  "h-9 rounded-lg border border-line bg-surface px-2 text-xs font-medium text-foreground outline-none transition hover:border-primary focus:border-primary focus:ring-4 focus:ring-primary/10";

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

  const activeKey = navItems.find((item) => item.to === pathname)?.key;
  const initials =
    user?.name
      ?.split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "POS";

  return (
    <div className="flex h-screen bg-background text-foreground">
      {open && (
        <button
          type="button"
          aria-label={t("common.actions.close")}
          className="fixed inset-0 z-30 bg-overlay backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`${
          open ? "translate-x-0" : "-translate-x-full"
        } fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-card shadow-card transition-transform duration-200 ease-out lg:static lg:translate-x-0 lg:shadow-none`}
      >
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-forest-deep text-primary-contrast shadow-card">
            <UtensilsCrossed size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold tracking-tight text-primary">{t("app.name")}</div>
            <div className="truncate text-[11px] text-muted">{t("app.tagline", { defaultValue: "Fast, reliable counter service" })}</div>
          </div>
          <button
            type="button"
            className="rounded-lg p-1.5 text-muted transition hover:bg-surface hover:text-foreground lg:hidden"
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
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-primary text-primary-contrast shadow-card"
                    : "text-muted hover:bg-surface hover:text-foreground"
                }`
              }
            >
              <item.icon size={18} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{t(`nav.${item.key}`)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[11px] font-semibold text-accent">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-foreground">{user?.name ?? "—"}</div>
              <div className="truncate text-[11px] capitalize text-muted">{user?.role}</div>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 px-4 md:px-6">
          <button
            type="button"
            className="rounded-lg p-2 text-muted transition hover:bg-surface hover:text-foreground lg:hidden"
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
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="rounded-lg border border-line bg-card p-2 text-muted transition hover:border-danger/40 hover:bg-danger/10 hover:text-danger"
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
