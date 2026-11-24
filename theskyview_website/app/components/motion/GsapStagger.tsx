"use client";

import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  childSelector?: string;
  stagger?: number;
  y?: number;
  once?: boolean;
  start?: string;
};

/**
 * Layout-only wrapper. `GsapExperience` animates the direct children with a
 * single ScrollTrigger, so no extra wrapper transforms are introduced.
 */
export function GsapStagger({
  children,
  className,
  stagger = 0.08,
  y = 24,
}: Props) {
  return (
    <div
      className={className}
      data-gsap="stagger"
      data-stagger={stagger}
      data-y={y}
    >
      {children}
    </div>
  );
}
