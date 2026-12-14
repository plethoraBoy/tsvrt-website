"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/utils/utils";

/* Selectors that should swell the cursor when the pointer rests on them. */
const INTERACTIVE_SELECTORS =
  "a, button, [role='button'], [role='link'], input, select, textarea, [data-custom-cursor-interactive]";

/**
 * A lightweight custom pointer cursor for desktop.
 *
 * - Follows the pointer with a smooth spring-like ease. Position is applied
 *   imperatively to the DOM node inside rAF (never read from a ref during
 *   render), so the component does not re-render at 60 fps.
 * - Pointer position comes from a `window` pointer listener: it receives every
 *   move without blocking clicks, canvas drag, or any element beneath it.
 * - Grows when resting over an interactive element (`elementFromPoint` each
 *   frame handles nested children and canvas overlays).
 * - Disabled under reduced motion and on touch devices, where the native
 *   cursor/touch is the correct affordance.
 */
export function CustomCursor() {
  const reduceMotion = useReducedMotion();
  const [isTouch, setIsTouch] = useState(false);
  const [hover, setHover] = useState(false);

  const cursorRef = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0 }); // raw pointer position
  const current = useRef({ x: 0, y: 0 }); // lerped render position
  const rafRef = useRef<number | null>(null);
  const lastInteractive = useRef<Element | null>(null);

  const onPointerMove = useCallback((event: PointerEvent) => {
    target.current.x = event.clientX;
    target.current.y = event.clientY;
  }, []);

  useEffect(() => {
    if (reduceMotion || isTouch) return;

    const loop = () => {
      // Hover detection uses the raw pointer position so the cursor responds
      // the instant the pointer enters an interactive element; the rendered
      // position (current) lags slightly for smoothness.
      const el = document.elementFromPoint(target.current.x, target.current.y);
      const interactive = (el?.closest(INTERACTIVE_SELECTORS) ?? null) as Element | null;
      if (interactive !== lastInteractive.current) {
        lastInteractive.current = interactive;
        setHover(Boolean(interactive));
      }

      // Spring-like ease toward the pointer.
      current.current.x += (target.current.x - current.current.x) * 0.16;
      current.current.y += (target.current.y - current.current.y) * 0.16;

      const node = cursorRef.current;
      if (node) {
        node.style.transform = `translate3d(${current.current.x}px, ${current.current.y}px, 0)`;
      }
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    const onTouchStart = () => setIsTouch(true);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchstart", onTouchStart);
    };
  }, [reduceMotion, isTouch, onPointerMove]);

  const size = hover ? 48 : 24;

  return (
    <>
      {/* The visible cursor. pointer-events: none so it never blocks interaction. */}
      <div
        ref={cursorRef}
        data-custom-cursor="target"
        className={cn(
          "fixed z-[9999] pointer-events-none rounded-full border border-[#C59135]/40 bg-[#C59135]/10 backdrop-blur-md",
          "shadow-[0_0_24px_rgba(197,145,53,0.12)] transition-all duration-200 ease-out",
          hover ? "ring-2 ring-[#C59135]/60" : "",
        )}
        style={{
          width: size,
          height: size,
          // Initial transform; rAF takes over positioning immediately after mount.
          transform: "translate3d(0, 0, 0)",
        }}
        aria-hidden="true"
      />
    </>
  );
}
