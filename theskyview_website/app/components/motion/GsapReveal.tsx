"use client";

import type { ReactNode } from "react";

export type GsapRevealVariant =
  | "fade-up"
  | "fade-in"
  | "slide-left"
  | "slide-right"
  | "scale"
  | "clip-up";

type Props = {
  children: ReactNode;
  className?: string;
  variant?: GsapRevealVariant;
  delay?: number;
  duration?: number;
  y?: number;
  once?: boolean;
  start?: string;
};

/**
 * Layout-only wrapper. The shared GSAP controller in `GsapExperience` reads the
 * data attributes and performs the actual scroll animation. Nothing is hidden
 * until JavaScript runs, so content is never lost if GSAP is unavailable.
 */
export function GsapReveal({
  children,
  className,
  variant = "fade-up",
  delay = 0,
}: Props) {
  return (
    <div
      className={className}
      data-gsap="reveal"
      data-variant={variant}
      data-delay={delay}
    >
      {children}
    </div>
  );
}
