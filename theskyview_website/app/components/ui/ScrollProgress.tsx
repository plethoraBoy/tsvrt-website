"use client";

import { motion, useScroll, useSpring } from "motion/react";

/**
 * Global gold scroll progress hairline pinned to the top of the viewport.
 * The scaleX spring keeps the indicator smooth without layout impact.
 */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      className="fixed left-0 right-0 top-0 z-[120] h-[2px] origin-left bg-gradient-to-r from-[#c9a96a] via-[#f0dcaa] to-[#c9a96a]"
      style={{ scaleX }}
      aria-hidden="true"
    />
  );
}
