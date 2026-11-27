"use client";

import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  /** Total vertical travel in percent, split around the resting position. */
  y?: number;
  scrub?: number | boolean;
};

/**
 * Layout-only wrapper. `GsapExperience` applies the scrubbed parallax to this
 * element, leaving the child image free for its existing hover zoom.
 */
export function GsapParallax({ children, className, y = 40 }: Props) {
  return (
    <div className={className} data-gsap="parallax" data-y={y}>
      {children}
    </div>
  );
}
