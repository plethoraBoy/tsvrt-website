import type { Transition } from "motion/react";

/**
 * Shared spring presets. Keep motion physical, restrained and consistent
 * across the whole application instead of tuning each component separately.
 */
export const springs = {
  soft: { type: "spring", stiffness: 200, damping: 26, mass: 0.9 },
  snappy: { type: "spring", stiffness: 360, damping: 28, mass: 0.8 },
  gentle: { type: "spring", stiffness: 120, damping: 22 },
  springy: { type: "spring", stiffness: 420, damping: 18, mass: 0.7 },
  modal: { type: "spring", stiffness: 280, damping: 30 },
} satisfies Record<string, Transition>;

/** Duration-based curves for opacity, colour and other non-physical values. */
export const eases = {
  smooth: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  quick: { duration: 0.28, ease: [0.4, 0, 0.2, 1] },
  reveal: { duration: 0.75, ease: [0.16, 1, 0.3, 1] },
} satisfies Record<string, Transition>;
