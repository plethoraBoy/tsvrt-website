"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  BarChart3,
  ChefHat,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Table2,
  Utensils,
  Users,
  X,
} from "lucide-react";
import LocaleSwitcher from "@/components/layout/LocaleSwitcher";
import ThemeSwitcher from "@/components/layout/ThemeSwitcher";
import { cn } from "@/lib/cn";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useAuthStore } from "@/store/authStore";

const navItems = [
  { to: "/", key: "dashboard", icon: LayoutDashboard },
  { to: "/pos", key: "pos", icon: Utensils },
  { to: "/orders", key: "orders", icon: ClipboardList },
  { to: "/kitchen", key: "kitchen", icon: ChefHat },
  { to: "/menu", key: "menu", icon: Utensils },
  { to: "/tables", key: "tables", icon: Table2 },
  { to: "/inventory", key: "inventory", icon: Package },
  { to: "/customers", key: "customers", icon: Users },
  { to: "/staff", key: "staff", icon: Users },
  { to: "/reports", key: "reports", icon: BarChart3 },
  { to: "/settings", key: "settings", icon: Settings },
] as const;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (to: string) =>
    to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);

  return (
    <div className="app-shell flex h-screen overflow-hidden bg-background text-foreground">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 flex flex-col border-r border-line bg-gradient-to-b from-card to-surface transition-all duration-200 md:static md:translate-x-0",
          collapsed ? "md:w-20" : "md:w-72",
          "w-72",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className={cn("flex h-16 shrink-0 items-center border-b border-line px-4", collapsed ? "md:justify-center md:px-2" : "justify-between")}>
          <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={t("app.name")}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-contrast shadow-card">
              <Utensils size={19} aria-hidden />
            </span>
            <span className={cn("truncate text-base font-extrabold tracking-tight text-primary", collapsed && "md:hidden")}>
              {t("app.name")}
            </span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-1.5 text-muted transition hover:bg-surface hover:text-foreground md:hidden"
            onClick={() => setOpen(false)}
            aria-label={t("common.actions.close")}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2" aria-label={t("nav.dashboard")}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                href={item.to}
                onClick={() => setOpen(false)}
                title={collapsed ? t(`nav.${item.key}`) : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                  collapsed && "md:justify-center md:px-2",
                  active
                    ? "bg-primary text-primary-contrast shadow-card"
                    : "text-muted hover:bg-surface hover:text-foreground",
                )}
              >
                <Icon size={18} className="shrink-0" aria-hidden />
                <span className={cn("truncate", collapsed && "md:hidden")}>{t(`nav.${item.key}`)}</span>
              </Link>
            );
          })}
        </nav>

        <div className={cn("shrink-0 border-t border-line p-3", collapsed && "md:px-2")}>
          <div className={cn("flex items-center gap-3 rounded-xl bg-surface p-2", collapsed && "md:justify-center")}>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-extrabold text-primary">
              {(user?.name ?? "?").slice(0, 2).toUpperCase()}
            </span>
            <div className={cn("min-w-0", collapsed && "md:hidden")}>
              <p className="truncate text-xs font-bold">{user?.name}</p>
              <p className="truncate text-[10px] uppercase tracking-wide text-muted">{user?.role}</p>
            </div>
          </div>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          aria-label={t("common.actions.close")}
          className="fixed inset-0 z-20 bg-overlay backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass flex h-16 shrink-0 items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-lg p-2 text-muted transition hover:bg-surface hover:text-foreground md:hidden"
              onClick={() => setOpen(true)}
              aria-label={t("common.actions.select")}
            >
              <Menu size={20} />
            </button>
            <button
              type="button"
              className="hidden rounded-lg p-2 text-muted transition hover:bg-surface hover:text-foreground md:inline-flex"
              onClick={() => setCollapsed((value) => !value)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            </button>
          </div>
          <div className="flex-1" />
          <LocaleSwitcher className="control-input text-sm" />
          <ThemeSwitcher className="control-input text-sm" />
          <div className="hidden text-sm font-semibold sm:block">
            {user?.name} <span className="font-normal text-muted">({user?.role})</span>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.replace("/login");
            }}
            className="rounded-lg p-2 text-muted transition hover:bg-surface hover:text-danger"
            aria-label={t("auth.signOut")}
            title={t("auth.signOut")}
          >
            <LogOut size={18} />
          </button>
        </header>
        <main className="min-h-0 flex-1 overflow-auto bg-background p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
