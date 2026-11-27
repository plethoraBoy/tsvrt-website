"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

/**
 * Desktop-only luxury cursor: a small gold dot with a lerped trailing ring.
 * The ring expands over interactive media/links and swaps its caption to
 * "View" or "Reserve". It never intercepts pointer events.
 */
export function Cursor() {
  const reduceMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [label, setLabel] = useState<string | null>(null);

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef({ x: -100, y: -100 });
  const ringPosRef = useRef({ x: -100, y: -100 });
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (!finePointer || reduceMotion) {
      setEnabled(false);
      return;
    }
    setEnabled(true);

    const onMove = (event: PointerEvent) => {
      targetRef.current = { x: event.clientX, y: event.clientY };
    };

    const onOver = (event: Event) => {
      const element = event.target as Element | null;
      const hoverTarget = element?.closest?.(
        "a[href], button, [data-cursor], img",
      ) as HTMLElement | null;

      if (!hoverTarget) {
        setHovering(false);
        setLabel(null);
        return;
      }

      const href = hoverTarget.getAttribute("href") ?? "";
      const text = hoverTarget.textContent?.trim() ?? "";
      const nextLabel = href === "#book" || /reserve|book/i.test(text) ? "Reserve" : "View";

      setHovering(true);
      setLabel(nextLabel);
    };

    const tick = () => {
      const current = ringPosRef.current;
      const next = {
        x: current.x + (targetRef.current.x - current.x) * 0.16,
        y: current.y + (targetRef.current.y - current.y) * 0.16,
      };
      ringPosRef.current = next;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetRef.current.x}px, ${targetRef.current.y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${next.x}px, ${next.y}px, 0) translate(-50%, -50%) scale(${
          hovering ? 1.35 : 1
        })`;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      cancelAnimationFrame(rafRef.current);
      setHovering(false);
      setLabel(null);
      setEnabled(false);
    };
  }, [enabled, hovering, reduceMotion]);

  if (!enabled) {
    return null;
  }

  return (
    <>
      <div
        ref={ringRef}
        className="pointer-events-none fixed left-0 top-0 z-[150] h-10 w-10 rounded-full border border-[#c9a96a]/60 bg-[#0c0b09]/40 backdrop-blur-md"
        style={{
          transform: `translate3d(${ringPosRef.current.x}px, ${ringPosRef.current.y}px, 0) translate(-50%, -50%) scale(${
            hovering ? 1.35 : 1
          })`,
        }}
        aria-hidden="true"
      >
        <span className="absolute inset-0 flex items-center justify-center text-center text-[9px] font-semibold uppercase tracking-[0.18em] text-[#f5efe6]">
          {label ?? ""}
        </span>
      </div>
      <div
        ref={dotRef}
        className="pointer-events-none fixed left-0 top-0 z-[151] h-1.5 w-1.5 rounded-full bg-[#c9a96a]"
        style={{
          transform: `translate3d(${targetRef.current.x}px, ${targetRef.current.y}px, 0) translate(-50%, -50%)`,
        }}
        aria-hidden="true"
      />
    </>
  );
}
