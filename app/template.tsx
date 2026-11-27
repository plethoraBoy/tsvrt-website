"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { eases } from "@/lib/motion";

/**
 * App Router remounts templates on navigation, so this provides a lightweight
 * page enter transition for the current route and any future routes.
 */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={eases.smooth}
    >
      {children}
    </motion.div>
  );
}
