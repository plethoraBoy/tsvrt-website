"use client";

import { Dialog } from "@headlessui/react";
import { X } from "lucide-react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import Image from "next/image";
import { MotionButton, MotionLink } from "./motion/Pressable";
import { drawerVariants, overlayVariants, springs } from "@/lib/motion";

const menuItems = [
  { name: "Home", href: "#home" },
  { name: "Menu", href: "#menu" },
  { name: "About", href: "#about-us" },
  { name: "Why Us", href: "#why-us" },
  { name: "Contact", href: "#contact-us" },
];

const itemVariants = {
  hidden: { opacity: 0, y: -18 },
  visible: { opacity: 1, y: 0, transition: springs.snappy },
};

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("#home");

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  // One listener, cleaned up on unmount (StrictMode-safe).
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Highlight the section currently in view (used by the shared indicator).
  useEffect(() => {
    const sections = menuItems
      .map((item) => document.querySelector(item.href))
      .filter((element): element is Element => element !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveSection(`#${visible.target.id}`);
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: [0, 0.2, 0.5] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  const closeMenu = () => setIsOpen(false);

  return (
    <header
      className={`fixed top-0 w-full z-50 px-6 py-4 transition-colors duration-300 ${
        scrolled
          ? "bg-black/40 backdrop-blur-xl border-b border-white/10 shadow-lg shadow-black/20"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <MotionLink
          href="#home"
          aria-label="SkyView — back to top"
          className="flex min-h-[44px] items-center gap-2 rounded-xl px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400"
        >
          <Image
            src="/assets/images/logo-white.png"
            alt="SkyView logo"
            width={50}
            height={50}
            priority
            className="max-w-full h-auto"
          />
          <span className="text-white font-bold text-xl hidden sm:block">
            SkyView
          </span>
        </MotionLink>

        <nav className="hidden lg:flex gap-8 items-center" aria-label="Main navigation">
          {menuItems.map((item) => (
            <MotionLink
              key={item.name}
              href={item.href}
              whileHover={{ y: -2 }}
              className="relative py-1 text-white text-sm font-medium transition-colors hover:text-amber-400 focus-visible:text-amber-400 focus-visible:outline-none"
            >
              {item.name}
              {activeSection === item.href && (
                <motion.span
                  layoutId="nav-active-indicator"
                  className="absolute -bottom-1 left-0 right-0 h-0.5 rounded-full bg-amber-400"
                  transition={springs.snappy}
                />
              )}
            </MotionLink>
          ))}
          <MotionLink
            href="#book"
            className="ml-4 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-600 text-white font-semibold shadow-lg shadow-amber-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Book Now
          </MotionLink>
        </nav>

        <MotionButton
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={isOpen}
          className="lg:hidden min-h-[44px] min-w-[44px] p-2.5 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          <span className="relative block h-6 w-6" aria-hidden="true">
            <motion.span
              className="absolute left-0 top-[7px] h-0.5 w-6 rounded-full bg-white"
              animate={{ rotate: isOpen ? 45 : 0, y: isOpen ? 5 : 0 }}
              transition={springs.snappy}
            />
            <motion.span
              className="absolute left-0 top-[17px] h-0.5 w-6 rounded-full bg-white"
              animate={{ rotate: isOpen ? -45 : 0, y: isOpen ? -5 : 0 }}
              transition={springs.snappy}
            />
          </span>
        </MotionButton>

        <AnimatePresence>
          {isOpen && (
            <Dialog
              as="div"
              open={isOpen}
              onClose={closeMenu}
              className="relative z-50 lg:hidden overflow-hidden"
            >
              <motion.div
                className="fixed inset-0 bg-black/70 backdrop-blur-md"
                variants={overlayVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                onClick={closeMenu}
                aria-hidden="true"
              />

              <motion.div
                className="fixed inset-0 flex flex-col bg-black/85 backdrop-blur-xl p-6 h-screen overflow-y-auto"
                variants={drawerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <div className="flex justify-end">
                  <MotionButton
                    type="button"
                    onClick={closeMenu}
                    aria-label="Close navigation menu"
                    className="p-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                  >
                    <X className="h-6 w-6 text-white" />
                  </MotionButton>
                </div>

                <motion.div
                  className="flex flex-col items-center justify-center mt-6 mb-16"
                  variants={itemVariants}
                >
                  <Image
                    src="/assets/images/logo-white.png"
                    alt=""
                    width={80}
                    height={80}
                    className="mb-4"
                  />
                  <p className="text-2xl sm:text-3xl font-bold text-white text-center break-words leading-tight">
                    The SkyView Restaurant
                    <br />
                    Multicuisine Restaurant
                  </p>
                  <p className="text-amber-400 mt-1 text-center">
                    Fine Dining Experience
                  </p>
                </motion.div>

                <motion.nav
                  className="flex flex-col items-center gap-6 flex-grow"
                  aria-label="Mobile navigation"
                  variants={{
                    visible: { transition: { staggerChildren: 0.07 } },
                  }}
                  initial="hidden"
                  animate="visible"
                >
                  {menuItems.map((item) => (
                    <motion.a
                      key={item.name}
                      href={item.href}
                      onClick={closeMenu}
                      whileHover={{ scale: 1.06, color: "#fbbf24" }}
                      whileTap={{ scale: 0.96 }}
                      className="text-2xl font-semibold text-white py-1 text-center focus-visible:text-amber-400 focus-visible:outline-none"
                      variants={itemVariants}
                    >
                      {item.name}
                    </motion.a>
                  ))}
                </motion.nav>

                <MotionLink
                  href="#book"
                  onClick={closeMenu}
                  className="mt-auto w-full max-w-md mx-auto px-6 py-4 rounded-full bg-gradient-to-r from-amber-500 to-yellow-600 text-white font-bold text-xl shadow-lg shadow-amber-500/20 flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                  variants={itemVariants}
                >
                  Book a Table
                </MotionLink>
              </motion.div>
            </Dialog>
          )}
        </AnimatePresence>
      </div>

      <motion.div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-0.5 origin-left bg-gradient-to-r from-amber-400 to-yellow-600"
        style={{ scaleX: progress }}
      />
    </header>
  );
}
