"use client";

import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { ArrowUpRight, Menu, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "./ui/ButtonLink";
import { ThemeToggle } from "./ui/ThemeToggle";
import { useCommandPalette } from "./providers/CommandPalette";
import { navItems, site } from "@/lib/site";
import { drawerVariants, eases, springs, staggerGroup } from "@/lib/motion";
import { cn } from "@/utils/utils";

const sectionIds = [
  "#home",
  "#about-us",
  "#menu",
  "#why-us",
  "#explore",
  "#banquet",
  "#events",
  "#gallery",
  "#book",
  "#contact-us",
];

const mobileItems = [{ label: "Home", href: "#home" }, ...navItems, { label: "Reserve", href: "#book" }];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
  const hideLockUntilRef = useRef(0);
  const [activeSection, setActiveSection] = useState("#home");
  const { open: openPalette } = useCommandPalette();
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 32);
      // Hide while travelling down, reveal while travelling up.
      if (Date.now() >= hideLockUntilRef.current) {
        setHidden(y > lastScrollY.current && y > 160);
      }
      lastScrollY.current = y;
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const releaseHideLock = () => {
      hideLockUntilRef.current = Date.now() + 1600;
    };
    window.addEventListener("skyview:anchor-scroll", releaseHideLock);
    return () => window.removeEventListener("skyview:anchor-scroll", releaseHideLock);
  }, []);

  useEffect(() => {
    const sections = sectionIds
      .map((id) => document.querySelector<HTMLElement>(id))
      .filter((element): element is HTMLElement => element !== null);

    if (!sections.length) return;

    let frame = 0;

    const updateActiveSection = () => {
      frame = 0;
      const header = document.querySelector("header");
      const probe = window.scrollY + (header?.offsetHeight ?? 80) + 24;

      let current = `#${sections[0].id}`;
      for (const section of sections) {
        const top = section.getBoundingClientRect().top + window.scrollY;
        if (top <= probe) current = `#${section.id}`;
      }
      setActiveSection(current);
    };

    const scheduleUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();

    const settleTimer = window.setTimeout(updateActiveSection, 450);

    if (document.fonts?.ready) {
      document.fonts.ready.then(updateActiveSection).catch(() => {});
    }

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("load", scheduleUpdate);
    window.addEventListener("hashchange", scheduleUpdate);

    return () => {
      window.clearTimeout(settleTimer);
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("load", scheduleUpdate);
      window.removeEventListener("hashchange", scheduleUpdate);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 80);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        return;
      }

      if (event.key !== "Tab" || !drawerRef.current) return;
      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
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

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      restoreFocusRef.current?.focus({ preventScroll: true });
    };
  }, [isOpen]);

  const closeMenu = () => setIsOpen(false);
  const overHero = !scrolled;

  return (
    <motion.header
      className={cn(
        "fixed inset-x-0 top-0 z-50 will-change-transform",
        "transition-[background-color,border-color] duration-700",
        scrolled
          ? "border-b border-line/10 bg-canvas/90 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent",
      )}
      initial={false}
      animate={{ y: hidden && !isOpen ? "-100%" : "0%" }}
      transition={{ type: "spring", stiffness: 200, damping: 30 }}
    >
      <div className="container-x flex h-[80px] items-center justify-between gap-6">
        <a
          href="#home"
          aria-label="The SkyView Rooftop, back to top"
          className="group flex min-h-[44px] shrink-0 flex-col justify-center leading-none"
        >
          <span
            className={cn(
              "signature text-[26px] leading-none transition-colors duration-500",
              overHero ? "text-white" : "text-ink",
            )}
          >
            The SkyView
          </span>
          <span
            className={cn(
              "mt-1.5 text-[8px] font-medium uppercase tracking-[0.34em] transition-colors duration-500",
              overHero ? "text-white/60" : "text-muted",
            )}
          >
            Rooftop · Chennai
          </span>
        </a>

        <nav className="hidden items-center gap-7 lg:flex xl:gap-9" aria-label="Primary">
          {navItems.map((item) => {
            const active = activeSection === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "relative flex min-h-[44px] items-center whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.24em] transition-colors duration-500",
                  overHero
                    ? active
                      ? "text-white"
                      : "text-white/65 hover:text-white"
                    : active
                      ? "text-ink"
                      : "text-ink/60 hover:text-ink",
                )}
              >
                {item.label}
                {active ? (
                  <motion.span
                    layoutId="nav-active-indicator"
                    className={cn(
                      "absolute inset-x-0 bottom-2 h-px",
                      overHero ? "bg-white/80" : "bg-brass",
                    )}
                    transition={springs.snappy}
                  />
                ) : null}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={openPalette}
            aria-label="Open command menu"
            className={cn(
              "hidden h-11 w-11 items-center justify-center transition-colors duration-500 md:flex",
              overHero
                ? "text-white/70 hover:text-white"
                : "text-muted hover:text-ink",
            )}
          >
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          <ThemeToggle variant={overHero ? "over-hero" : "default"} />

          <ButtonLink
            href="#book"
            className="hidden min-h-[44px] px-6 sm:inline-flex"
          >
            Reserve
          </ButtonLink>

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            className={cn(
              "flex h-11 w-11 items-center justify-center transition-colors duration-500 lg:hidden",
              overHero
                ? "text-white hover:text-white/70"
                : "text-ink hover:text-ink/70",
            )}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-px origin-left bg-brass"
        style={{ scaleX: progress }}
      />

      <AnimatePresence>
        {isOpen ? (
          <motion.div
            key="mobile-navigation"
            className="fixed inset-0 z-[70] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={eases.quick}
          >
            <div
              className="absolute inset-0 bg-black/70"
              onClick={closeMenu}
              aria-hidden="true"
            />

            <motion.div
              ref={drawerRef}
              id="mobile-navigation"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-navigation-title"
              variants={drawerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="absolute inset-0 flex h-[100svh] flex-col overflow-y-auto bg-canvas"
            >
              <h2 id="mobile-navigation-title" className="sr-only">
                Site navigation
              </h2>

              <div className="container-x flex h-[80px] shrink-0 items-center justify-between border-b border-line/10">
                <div className="flex flex-col leading-none">
                  <span className="signature text-[26px] leading-none text-ink">
                    The SkyView
                  </span>
                  <span className="mt-1.5 text-[8px] font-medium uppercase tracking-[0.34em] text-muted">
                    Rooftop · Chennai
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={closeMenu}
                    aria-label="Close navigation menu"
                    className="flex h-11 w-11 items-center justify-center text-ink transition-colors hover:text-ink/60"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <motion.nav
                className="container-x flex flex-1 flex-col justify-center py-8"
                aria-label="Mobile navigation"
                variants={staggerGroup(0.06, 0.1)}
                initial="hidden"
                animate="visible"
              >
                {mobileItems.map((item) => {
                  const active = activeSection === item.href;
                  return (
                    <motion.a
                      key={item.href + item.label}
                      href={item.href}
                      onClick={closeMenu}
                      aria-current={active ? "location" : undefined}
                      variants={{
                        hidden: { opacity: 0, y: 14 },
                        visible: {
                          opacity: 1,
                          y: 0,
                          transition: springs.snappy,
                        },
                      }}
                      className="group flex min-h-[60px] items-center justify-between gap-4 border-b border-line/10 py-3 text-ink"
                    >
                      <span
                        className={cn(
                          "display text-[2.1rem] leading-none transition-colors duration-500 group-hover:text-brass-ink",
                          active ? "text-brass-ink" : "text-ink",
                        )}
                      >
                        {item.label}
                      </span>
                      <ArrowUpRight className="h-5 w-5 text-muted transition-all duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brass-ink" />
                    </motion.a>
                  );
                })}
              </motion.nav>

              <div className="container-x shrink-0 border-t border-line/10 py-7">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex flex-col gap-1.5 text-sm text-muted">
                    <a href={site.phoneHref} className="link-underline w-fit text-ink">
                      {site.phone}
                    </a>
                    <span>
                      {site.hoursLabel} · {site.hours}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <ThemeToggle />
                    <ButtonLink
                      href="#book"
                      onClick={closeMenu}
                      className="flex-1 sm:flex-none"
                    >
                      Reserve a table
                    </ButtonLink>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.header>
  );
}
