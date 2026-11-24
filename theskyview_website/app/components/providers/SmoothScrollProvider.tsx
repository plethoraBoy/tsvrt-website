"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";

const SmoothScrollContext = createContext<Lenis | null>(null);

export const useSmoothScroll = () => useContext(SmoothScrollContext);

/**
 * Global buttery smooth scroll (Lenis) that stays in sync with GSAP ScrollTrigger.
 * Lenis owns the native scroll driver; GSAP receives scrubbed/scroll-driven tweens
 * through the shared ticker. Reduced motion falls back to native instant scrolling.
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
      autoRaf: false,
    });
    setLenis(instance);

    const ticker = (time: number) => instance.raf(time);
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);
    instance.on("scroll", ScrollTrigger.update);
    ScrollTrigger.refresh();

    return () => {
      gsap.ticker.remove(ticker);
      instance.off("scroll", ScrollTrigger.update);
      instance.destroy();
      setLenis(null);
    };
  }, []);

  return (
    <SmoothScrollContext.Provider value={lenis}>{children}</SmoothScrollContext.Provider>
  );
}
