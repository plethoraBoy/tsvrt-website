"use client";

import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { ArrowUpRight, Menu, Search, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MotionLink } from "./motion/Pressable";
import { ButtonLink } from "./ui/ButtonLink";
import { ThemeToggle } from "./ui/ThemeToggle";
import { useCommandPalette } from "./providers/CommandPalette";
import { navItems, site } from "@/lib/site";
import { chapterForHref } from "@/lib/chapters";
import { SkyClock } from "./sky/SkyClock";
import {
  drawerVariants,
  eases,
  springs,
  staggerGroup,
} from "@/lib/motion";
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

const mobileItems = [
  { label: "Home", href: "#home", index: "00" },
  navItems[0],
  navItems[1],
  navItems[2],
  navItems[3],
  { label: "Celebrations", href: "#banquet", index: "05" },
  { label: "Occasions", href: "#events", index: "06" },
  navItems[5],
  { label: "Reserve", href: "#book", index: "08" },
  navItems[6],
];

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
      setScrolled(y > 24);
      // Conditionally hide the bar while travelling down, reveal while travelling up.
      // Anchor-driven programmatic scrolls briefly defer the hide state so menu
      // links remain tappable during smooth navigation.
      if (Date.now() >= hideLockUntilRef.current) {
        setHidden(y > lastScrollY.current && y > 140);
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
      const probe = window.scrollY + (header?.offsetHeight ?? 72) + 24;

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

    // Fonts, images and the GSAP entry animations can move section tops after
    // the first paint. Re-check once everything has settled.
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
  const textColor = scrolled ? "text-ink" : "text-white";
  const mutedColor = scrolled ? "text-muted" : "text-white/80";

  return (
    <motion.header
      className={cn(
        "fixed inset-x-0 top-0 z-50 will-change-transform",
        "transition-[background-color,border-color,box-shadow,backdrop-filter] duration-500",
        scrolled
          ? "border-b border-line/10 bg-canvas/80 shadow-[0_10px_40px_-24px_rgba(0,0,0,0.45)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent",
      )}
      initial={false}
      animate={{ y: hidden && !isOpen ? "-100%" : "0%" }}
      transition={{ type: "spring", stiffness: 220, damping: 30 }}
    >
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <MotionLink
          href="#home"
          aria-label="The SkyView Rooftop, back to top"
          className="flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brass-ink"
        >
          <span
            className={cn(
              "relative h-9 w-9 overflow-hidden rounded-full border transition-colors duration-500",
              scrolled ? "border-line/15" : "border-white/25",
            )}
          >
            <Image
              src="/assets/images/logo-white.png"
              alt=""
              width={36}
              height={36}
              priority
              className={cn(
                "h-full w-full object-cover",
                scrolled ? "hidden dark:block" : "block",
              )}
            />
            <Image
              src="/assets/images/logo-black.png"
              alt=""
              width={36}
              height={36}
              priority
              className={cn(
                "h-full w-full object-cover",
                scrolled ? "block dark:hidden" : "hidden",
              )}
            />
          </span>
          <span className="flex flex-col leading-none">
            <span
              className={cn(
                "signature text-[24px] leading-none tracking-[0.01em] transition-colors duration-500",
                textColor,
              )}
            >
              The SkyView
            </span>
            <span
              className={cn(
                "mt-1 text-[8px] font-semibold uppercase tracking-[0.26em] transition-colors duration-500",
                mutedColor,
              )}
            >
              Rooftop · Chennai
            </span>
          </span>
        </MotionLink>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {navItems.map((item) => {
            const active = activeSection === item.href;
            const chapter = chapterForHref(item.href);
            return (
              <MotionLink
                key={item.href}
                href={item.href}
                aria-current={active ? "location" : undefined}
                whileHover={{ y: -1 }}
                className={cn(
                  "relative flex min-h-[44px] items-center whitespace-nowrap px-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors duration-300 xl:px-3",
                  scrolled
                    ? active
                      ? "text-ink"
                      : "text-ink/75 hover:text-ink"
                    : active
                      ? "text-white"
                      : "text-white/80 hover:text-white",
                )}
              >
                {item.label}
                {chapter ? (
                  <span
                    aria-hidden="true"
                    className="ml-1.5 hidden text-[8px] font-semibold tabular-nums tracking-[0.1em] text-brass-ink/80 min-[1360px]:inline"
                  >
                    {chapter.index}
                  </span>
                ) : null}
                {active ? (
                  <motion.span
                    layoutId="nav-active-indicator"
                    className={cn(
                      "absolute inset-x-3 bottom-1 h-px rounded-full",
                      scrolled ? "bg-brass" : "bg-sunset",
                    )}
                    transition={springs.snappy}
                  />
                ) : null}
              </MotionLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openPalette}
            aria-label="Open command menu"
            className={cn(
              "hidden h-11 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors duration-300 md:flex",
              scrolled
                ? "border-line/15 bg-ink/[0.03] text-muted hover:border-line/30 hover:text-ink"
                : "border-white/20 bg-white/5 text-white/70 hover:border-white/40 hover:text-white",
            )}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span className="hidden xl:block">Search</span>
            <kbd
              className={cn(
                "hidden rounded border px-1.5 py-0.5 text-[9px] font-semibold xl:block",
                scrolled ? "border-line/15 text-muted" : "border-white/20 text-white/80",
              )}
            >
              ⌘K
            </kbd>
          </button>

          <ThemeToggle variant={scrolled ? "default" : "over-hero"} />

          <ButtonLink
            href="#book"
            className="hidden min-h-[44px] px-5 text-[11px] uppercase tracking-[0.14em] sm:inline-flex"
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
              "flex h-11 w-11 items-center justify-center rounded-full border transition-colors duration-300 lg:hidden",
              scrolled
                ? "border-line/15 bg-ink/[0.03] text-ink hover:border-line/30"
                : "border-white/20 bg-white/5 text-white hover:border-white/40",
            )}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r from-brass via-brass-bright to-brass"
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
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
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

              <div className="container-x flex h-[72px] shrink-0 items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="relative h-9 w-9 overflow-hidden rounded-full border border-line/15">
                    <Image
                      src="/assets/images/logo-black.png"
                      alt=""
                      width={36}
                      height={36}
                      className="h-full w-full object-cover dark:hidden"
                    />
                    <Image
                      src="/assets/images/logo-white.png"
                      alt=""
                      width={36}
                      height={36}
                      className="hidden h-full w-full object-cover dark:block"
                    />
                  </span>
                  <span className="flex flex-col leading-none">
                    <span className="signature text-[24px] leading-none text-ink">
                      The SkyView
                    </span>
                    <span className="mt-1 text-[8px] font-semibold uppercase tracking-[0.26em] text-muted">
                      Rooftop · Chennai
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu();
                      window.setTimeout(openPalette, 120);
                    }}
                    aria-label="Search the site"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-line/15 bg-ink/[0.03] text-ink transition-colors hover:border-line/30"
                  >
                    <Search className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={closeMenu}
                    aria-label="Close navigation menu"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-line/15 bg-ink/[0.03] text-ink transition-colors hover:border-line/30"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <motion.nav
                className="container-x flex flex-1 flex-col justify-center py-6"
                aria-label="Mobile navigation"
                variants={staggerGroup(0.055, 0.08)}
                initial="hidden"
                animate="visible"
              >
                {mobileItems.map((item) => {
                  const active = activeSection === item.href;
                  const chapter = chapterForHref(item.href);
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
                      className="group flex min-h-[58px] items-center justify-between gap-4 border-b border-line/10 py-3 text-ink"
                    >
                      <span className="flex items-baseline gap-4">
                        <span className="flex w-10 shrink-0 flex-col gap-1">
                          <span className="text-[10px] font-semibold tracking-[0.16em] text-brass-ink">
                            {item.index}
                          </span>
                          {chapter ? (
                            <span className="text-[8px] font-medium tabular-nums tracking-[0.12em] text-muted">
                              {chapter.time}
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            "display text-[2rem] leading-none transition-colors group-hover:text-brass-ink",
                            active ? "text-brass-ink" : "text-ink",
                          )}
                        >
                          {item.label}
                        </span>
                      </span>
                      <ArrowUpRight className="h-5 w-5 text-muted transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brass-ink" />
                    </motion.a>
                  );
                })}
              </motion.nav>

              <div className="container-x shrink-0 border-t border-line/10 py-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-1 text-sm text-muted">
                    <a href={site.phoneHref} className="link-underline w-fit text-ink">
                      {site.phone}
                    </a>
                    <span>
                      {site.hoursLabel} · {site.hours}
                    </span>
                    <SkyClock className="mt-1 text-muted" />
                  </div>
                  <div className="flex items-center gap-2">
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
