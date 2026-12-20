import type { Transition } from "motion/react";

/**
 * Shared motion presets. The house style is slow and weighty: long eases for
 * reveals, soft springs for interactive surfaces, nothing bouncy.
 */
export const springs = {
  soft: { type: "spring", stiffness: 120, damping: 24, mass: 1 },
  snappy: { type: "spring", stiffness: 220, damping: 30, mass: 0.9 },
  gentle: { type: "spring", stiffness: 90, damping: 22 },
  springy: { type: "spring", stiffness: 320, damping: 24, mass: 0.8 },
  modal: { type: "spring", stiffness: 200, damping: 30 },
} satisfies Record<string, Transition>;

/** Duration-based curves for opacity, colour and other non-physical values. */
export const eases = {
  smooth: { duration: 0.9, ease: [0.16, 1, 0.3, 1] },
  quick: { duration: 0.35, ease: [0.4, 0, 0.2, 1] },
  reveal: { duration: 1.1, ease: [0.16, 1, 0.3, 1] },
} satisfies Record<string, Transition>;
