"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { springs } from "@/lib/motion";

/**
 * App-wide motion defaults. `reducedMotion="user"` makes Motion skip transform
 * and layout animations for people who prefer reduced motion, while keeping
 * subtle opacity fades. All motion components inherit this configuration.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={springs.soft}>
      {children}
    </MotionConfig>
  );
}
