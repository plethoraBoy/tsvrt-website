"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  CalendarDays,
  Copy,
  Mail,
  MapPin,
  Moon,
  Phone,
  Search,
  Sparkles,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { navItems, site } from "@/lib/site";
import { chapterForHref } from "@/lib/chapters";
import { eases, springs } from "@/lib/motion";
import { useTheme } from "./ThemeProvider";
import { useToast } from "./ToastProvider";

type Command = {
  id: string;
  label: string;
  hint?: string;
  group: "Navigate" | "Reserve" | "Actions";
  icon: LucideIcon;
  keywords?: string;
  run: () => void;
};

type CommandPaletteContextValue = {
  open: () => void;
  close: () => void;
};

const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(null);

function focusSection(href: string) {
  const target = document.querySelector<HTMLElement>(href);
  if (!target) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  window.history.replaceState(null, "", href);
  window.setTimeout(() => {
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    target.addEventListener(
      "blur",
      () => target.removeAttribute("tabindex"),
      { once: true },
    );
  }, reduce ? 0 : 500);
}

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();

  const open = useCallback(() => {
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    setQuery("");
    setActiveIndex(0);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const commands = useMemo<Command[]>(() => {
    const navigation: Command[] = navItems.map((item) => {
      const chapter = chapterForHref(item.href);
      return {
        id: `nav-${item.href}`,
        label: item.label,
        hint: chapter ? `${item.index} · ${chapter.time}` : item.index,
        group: "Navigate",
        icon: ArrowUpRight,
        keywords: `go to section ${item.label} ${chapter?.label ?? ""}`,
        run: () => focusSection(item.href),
      };
    });

    const reserve: Command[] = [
      {
        id: "reserve-table",
        label: "Reserve a table",
        hint: "00:00 · Booking",
        group: "Reserve",
        icon: CalendarDays,
        keywords: "book table reservation dinner lunch",
        run: () => focusSection("#book"),
      },
      {
        id: "plan-event",
        label: "Plan a celebration",
        hint: "23:00 · Events",
        group: "Reserve",
        icon: Sparkles,
        keywords: "party birthday corporate banquet event private",
        run: () => focusSection("#events"),
      },
    ];

    const actions: Command[] = [
      {
        id: "call",
        label: `Call ${site.phone}`,
        group: "Actions",
        icon: Phone,
        keywords: "phone contact speak",
        run: () => {
          window.location.href = site.phoneHref;
        },
      },
      {
        id: "email",
        label: "Email the restaurant",
        hint: site.email,
        group: "Actions",
        icon: Mail,
        keywords: "contact message write",
        run: () => {
          window.location.href = site.emailHref;
        },
      },
      {
        id: "directions",
        label: "Get directions",
        hint: "Google Maps",
        group: "Actions",
        icon: MapPin,
        keywords: "map address location ambattur chennai",
        run: () => {
          window.open(site.mapLink, "_blank", "noopener,noreferrer");
        },
      },
      {
        id: "copy-email",
        label: "Copy email address",
        group: "Actions",
        icon: Copy,
        keywords: "clipboard copy",
        run: async () => {
          try {
            await navigator.clipboard.writeText(site.email);
            toast({
              title: "Email copied",
              description: site.email,
              variant: "success",
            });
          } catch {
            toast({
              title: "Could not copy",
              description: `Our email is ${site.email}`,
              variant: "error",
            });
          }
        },
      },
      {
        id: "theme",
        label: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
        group: "Actions",
        icon: theme === "dark" ? Sun : Moon,
        keywords: "theme dark light appearance",
        run: toggleTheme,
      },
    ];

    return [...navigation, ...reserve, ...actions];
  }, [theme, toast, toggleTheme]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return commands;
    return commands.filter((command) =>
      `${command.label} ${command.hint ?? ""} ${command.keywords ?? ""}`
        .toLowerCase()
        .includes(needle),
    );
  }, [commands, query]);

  const groups = useMemo(() => {
    const order: Command["group"][] = ["Navigate", "Reserve", "Actions"];
    return order
      .map((group) => ({
        group,
        items: filtered.filter((command) => command.group === group),
      }))
      .filter((entry) => entry.items.length > 0);
  }, [filtered]);

  // Derive the active item instead of clamping it in an effect. The list can
  // shrink while the palette is open, and this keeps the selection valid.
  const safeActiveIndex =
    filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
      restoreFocusRef.current?.focus({ preventScroll: true });
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((current) =>
          filtered.length === 0 ? 0 : (current + 1) % filtered.length,
        );
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((current) =>
          filtered.length === 0
            ? 0
            : (current - 1 + filtered.length) % filtered.length,
        );
      }
      if (event.key === "Enter") {
        const command = filtered[Math.min(activeIndex, filtered.length - 1)];
        if (!command) return;
        event.preventDefault();
        close();
        command.run();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, close, filtered, isOpen]);

  useEffect(() => {
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (isOpen) {
          close();
        } else {
          open();
        }
      }
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [close, isOpen, open]);

  const onPanelKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input, [href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.offsetParent !== null);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const value = useMemo(() => ({ open, close }), [close, open]);

  let flatIndex = -1;

  return (
    <CommandPaletteContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            className="fixed inset-0 z-[80] flex items-start justify-center bg-black/60 px-4 pt-[12vh] sm:pt-[16vh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={eases.quick}
            onClick={close}
          >
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label="Command palette"
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={springs.modal}
              onClick={(event) => event.stopPropagation()}
              onKeyDown={onPanelKeyDown}
              className="corner-ticks w-full max-w-xl overflow-hidden border border-line/20 bg-surface shadow-2xl shadow-black/40"
            >
              <div className="flex items-center justify-between gap-4 border-b border-line/10 px-4 py-2.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-muted">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="text-brass-ink">The Sky Ledger</span>
                  <span className="h-px w-6 bg-line/25" aria-hidden="true" />
                  <span className="truncate">Evening index</span>
                </span>
                <span className="shrink-0 tabular-nums">18:30 → 02:00</span>
              </div>
              <div className="flex items-center gap-3 border-b border-line/10 px-4">
                <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls="command-list"
                  aria-autocomplete="list"
                  aria-activedescendant={
                    filtered[safeActiveIndex]
                      ? `command-${filtered[safeActiveIndex].id}`
                      : undefined
                  }
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder="Search sections, reservations, actions…"
                  className="h-14 min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none"
                />
                <kbd className="hidden shrink-0 rounded-md border border-line/15 bg-ink/5 px-1.5 py-1 text-[10px] font-semibold text-muted sm:block">
                  ESC
                </kbd>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close command palette"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-ink/5 hover:text-ink sm:hidden"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div
                id="command-list"
                role="listbox"
                aria-label="Commands"
                className="max-h-[min(60vh,440px)] overflow-y-auto p-2"
              >
                {filtered.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <p className="text-sm font-medium text-ink">No chapter found</p>
                    <p className="mt-1 text-sm text-muted">
                      Try “menu”, “reserve” or “call”.
                    </p>
                  </div>
                ) : (
                  groups.map(({ group, items }) => (
                    <div key={group} className="mb-1 last:mb-0">
                      <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
                        {group === "Navigate" ? "Chapters" : group}
                      </p>
                      {items.map((command) => {
                        flatIndex += 1;
                        const index = flatIndex;
                        const Icon = command.icon;
                        const active = index === safeActiveIndex;
                        return (
                          <button
                            key={command.id}
                            id={`command-${command.id}`}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onMouseEnter={() => setActiveIndex(index)}
                            onClick={() => {
                              close();
                              command.run();
                            }}
                            className={`relative flex min-h-[48px] w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                              active ? "bg-brass/10 text-ink" : "text-ink/85 hover:bg-ink/5"
                            }`}
                          >
                            {active ? (
                              <span
                                aria-hidden="true"
                                className="absolute inset-y-2 left-0 w-0.5 bg-brass"
                              />
                            ) : null}
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border ${
                                active
                                  ? "border-brass/30 bg-brass/10 text-brass-ink"
                                  : "border-line/10 bg-ink/[0.03] text-muted"
                              }`}
                            >
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 flex-1 truncate text-sm font-medium">
                              {command.label}
                            </span>
                            {command.hint ? (
                              <span className="hidden shrink-0 text-[11px] tabular-nums text-muted sm:block">
                                {command.hint}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-line/10 px-4 py-3 text-[11px] text-muted">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <kbd className="rounded border border-line/15 bg-ink/5 px-1.5 py-0.5 text-[10px]">↑</kbd>
                    <kbd className="rounded border border-line/15 bg-ink/5 px-1.5 py-0.5 text-[10px]">↓</kbd>
                    to navigate
                  </span>
                  <span className="hidden items-center gap-1 sm:flex">
                    <kbd className="rounded border border-line/15 bg-ink/5 px-1.5 py-0.5 text-[10px]">↵</kbd>
                    to select
                  </span>
                </div>
                <span className="hidden sm:block">The Sky Ledger · Chennai</span>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </CommandPaletteContext.Provider>
  );
}

export function useCommandPalette() {
  const context = useContext(CommandPaletteContext);
  if (!context) {
    throw new Error("useCommandPalette must be used inside CommandPaletteProvider");
  }
  return context;
}
