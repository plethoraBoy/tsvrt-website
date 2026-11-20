"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cardHover, cardTap, hoverLift, springs, tapPress } from "@/lib/motion";

type MotionButtonProps = React.ComponentProps<typeof motion.button>;

/** Button with the shared hover-lift / press feedback and keyboard-safe focus. */
export function MotionButton({
  whileHover = hoverLift,
  whileTap = tapPress,
  transition = springs.snappy,
  ...props
}: MotionButtonProps) {
  return (
    <motion.button
      whileHover={whileHover}
      whileTap={whileTap}
      transition={transition}
      {...props}
    />
  );
}

type MotionLinkProps = React.ComponentProps<typeof motion.a> & { children?: ReactNode };

/** Anchor that behaves like `MotionButton` but keeps native link semantics. */
export function MotionLink({
  whileHover = hoverLift,
  whileTap = tapPress,
  transition = springs.snappy,
  ...props
}: MotionLinkProps) {
  return (
    <motion.a
      whileHover={whileHover}
      whileTap={whileTap}
      transition={transition}
      {...props}
    />
  );
}

type HoverLiftProps = React.ComponentProps<typeof motion.div> & { children?: ReactNode };

/** Generic interactive surface (cards, tiles) with elevation on hover. */
export function HoverLift({
  whileHover = cardHover,
  whileTap = cardTap,
  transition = springs.soft,
  ...props
}: HoverLiftProps) {
  return (
    <motion.div
      whileHover={whileHover}
      whileTap={whileTap}
      transition={transition}
      {...props}
    />
  );
}
