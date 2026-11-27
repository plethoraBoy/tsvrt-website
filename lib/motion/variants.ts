import type { TargetAndTransition, Variants } from "motion/react";
import { eases, springs } from "./transitions";

type Delay = number | undefined;

/** Scroll/entrance reveals. Each accepts an optional per-element delay. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: (delay: Delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { ...eases.smooth, delay },
  }),
  exit: { opacity: 0, y: -12, transition: eases.quick },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: (delay: Delay = 0) => ({
    opacity: 1,
    transition: { ...eases.smooth, delay },
  }),
  exit: { opacity: 0, transition: eases.quick },
};

export const zoomIn: Variants = {
  hidden: { opacity: 0, scale: 0.92, y: 16 },
  visible: (delay: Delay = 0) => ({
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { ...eases.reveal, delay },
  }),
  exit: { opacity: 0, scale: 0.96, transition: eases.quick },
};

export const slideFromLeft: Variants = {
  hidden: { opacity: 0, x: -48 },
  visible: (delay: Delay = 0) => ({
    opacity: 1,
    x: 0,
    transition: { ...eases.smooth, delay },
  }),
  exit: { opacity: 0, x: -24, transition: eases.quick },
};

export const slideFromRight: Variants = {
  hidden: { opacity: 0, x: 48 },
  visible: (delay: Delay = 0) => ({
    opacity: 1,
    x: 0,
    transition: { ...eases.smooth, delay },
  }),
  exit: { opacity: 0, x: 24, transition: eases.quick },
};

/** Parent orchestration for staggered children. */
export const staggerGroup = (stagger = 0.09, delay = 0): Variants => ({
  hidden: {},
  visible: {
    transition: { staggerChildren: stagger, delayChildren: delay },
  },
  exit: {
    transition: { staggerChildren: 0.04, staggerDirection: -1 },
  },
});

/** Animated surfaces: dialogs, drawers, dropdowns and toasts. */
export const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: eases.quick },
  exit: { opacity: 0, transition: eases.quick },
};

export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: 18 },
  visible: { opacity: 1, scale: 1, y: 0, transition: springs.modal },
  exit: { opacity: 0, scale: 0.96, y: 10, transition: eases.quick },
};

export const drawerVariants: Variants = {
  hidden: { opacity: 0, y: "-100%" },
  visible: {
    opacity: 1,
    y: 0,
    transition: { ...springs.modal, staggerChildren: 0.07, delayChildren: 0.08 },
  },
  exit: { opacity: 0, y: "-100%", transition: { duration: 0.28 } },
};

export const popoverVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: -8 },
  visible: { opacity: 1, scale: 1, y: 0, transition: springs.snappy },
  exit: { opacity: 0, scale: 0.97, y: -6, transition: eases.quick },
};

/** Reusable gesture targets for buttons, links and interactive cards. */
export const hoverLift: TargetAndTransition = {
  y: -4,
  scale: 1.02,
  transition: springs.soft,
};

export const tapPress: TargetAndTransition = {
  scale: 0.97,
  transition: springs.snappy,
};

export const cardHover: TargetAndTransition = {
  y: -8,
  scale: 1.02,
  transition: springs.soft,
};

export const cardTap: TargetAndTransition = {
  scale: 0.985,
  transition: springs.snappy,
};

export const iconHover: TargetAndTransition = {
  rotate: 8,
  scale: 1.12,
  transition: springs.springy,
};

export const revealVariants = {
  fadeUp,
  fadeIn,
  zoomIn,
  slideFromLeft,
  slideFromRight,
} as const;

export type RevealVariant = keyof typeof revealVariants;
