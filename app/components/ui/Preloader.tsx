"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { site } from "@/lib/site";

/**
 * Global cinematic preloader. The gold hairlines draw first, the wordmark
 * settles, then the curtain wipes upward into the hero. Reduced-motion users see
 * the final state immediately and the loader does not block.
 */
export function Preloader() {
  const reduceMotion = useReducedMotion();
  const [done, setDone] = useState(false);

  if (reduceMotion || done) {
    return null;
  }

  return (
    <motion.div
      className="fixed inset-0 z-[130] flex h-screen w-screen items-center justify-center bg-[#0c0b09]"
      initial={{ clipPath: "inset(0 0 0 0)" }}
      animate={{ clipPath: "inset(0 0 100% 0)" }}
      transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }}
      onAnimationComplete={() => setDone(true)}
      aria-hidden="true"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center gap-6"
      >
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          className="h-px w-32 origin-left bg-gradient-to-r from-[#c9a96a] via-[#f0dcaa] to-[#c9a96a]"
        />
        <motion.p
          className="display text-center text-2xl text-[#f5efe6]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
        >
          {site.legalName}
        </motion.p>
      </motion.div>
    </motion.div>
  );
}
