"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";

const SmoothScrollContext = createContext<Lenis | null>(null);

export const useSmoothScroll = () => useContext(SmoothScrollContext);

/**
 * Global buttery smooth scroll (Lenis) that stays in sync with GSAP ScrollTrigger.
 * Lenis runs its own rAF loop (`autoRaf`). Reduced motion falls back to native
 * instant scrolling, and users who prefer reduced motion never get a Lenis
 * instance at all.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const instance = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
      autoRaf: true,
    });
    setLenis(instance);

    instance.on("scroll", ScrollTrigger.update);
    ScrollTrigger.refresh();

    return () => {
      instance.off("scroll", ScrollTrigger.update);
      instance.destroy();
      setLenis(null);
    };
  }, []);

  return (
    <SmoothScrollContext.Provider value={lenis}>{children}</SmoothScrollContext.Provider>
  );
}
