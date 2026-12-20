"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { ArrowUp } from "lucide-react";
import { popoverVariants, springs } from "@/lib/motion";

export const ScrollToTop = () => {
  const [visible, setVisible] = useState(false);
  const [atFooter, setAtFooter] = useState(false);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const toggleVisibility = () => setVisible(window.scrollY > 320);
    toggleVisibility();
    window.addEventListener("scroll", toggleVisibility, { passive: true });
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  // The footer already contains its own "Back to top" link, and the floating
  // button would sit over the copyright line. Step aside once it is in view.
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => setAtFooter(entries[0]?.isIntersecting ?? false),
      { rootMargin: "0px 0px -30% 0px" },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <AnimatePresence>
      {visible && !atFooter ? (
        <motion.button
          key="scroll-to-top"
          type="button"
          onClick={scrollToTop}
          variants={popoverVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          whileHover={{ y: -4, scale: 1.08 }}
          whileTap={{ scale: 0.9 }}
          transition={springs.snappy}
          className="fixed bottom-28 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-line/25 bg-canvas/85 text-brass-ink backdrop-blur-md transition-colors duration-500 hover:border-brass focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass-ink sm:bottom-6 sm:left-6 sm:right-auto"
          aria-label="Back to top"
        >
          <svg
            className="absolute inset-0 h-full w-full -rotate-90"
            viewBox="0 0 48 48"
            aria-hidden="true"
          >
            <circle
              cx="24"
              cy="24"
              r="22"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="2"
            />
            <motion.circle
              cx="24"
              cy="24"
              r="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              style={{ pathLength: progress }}
            />
          </svg>
          <ArrowUp className="relative h-5 w-5" aria-hidden="true" />
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
};
