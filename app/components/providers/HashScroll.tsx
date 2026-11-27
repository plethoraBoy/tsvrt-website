"use client";

import { useEffect } from "react";
import { gsap, registerGsap, ScrollToPlugin, ScrollTrigger } from "@/lib/gsap";
import { useSmoothScroll } from "./SmoothScrollProvider";

const HEADER_GAP = 12;

function headerOffset() {
  const header = document.querySelector("header");
  const height =
    header instanceof HTMLElement ? header.getBoundingClientRect().height : 72;
  return height + HEADER_GAP;
}

function targetTop(element: HTMLElement) {
  return Math.max(
    0,
    element.getBoundingClientRect().top + window.scrollY - headerOffset(),
  );
}

/**
 * In-page navigation owns anchor scrolling so it always lands the section top
 * exactly below the fixed header. We use programmatic window.scrollTo with a
 * computed offset; native CSS `scroll-behavior: smooth` is intentionally off
 * because it fights scripted scroll positioning and ScrollTrigger refreshes.
 */
export function HashScroll() {
  const lenisRef = useSmoothScroll();

  useEffect(() => {
    registerGsap();
    if (typeof window === "undefined") return;

    ScrollToPlugin.config({ autoKill: true });

    const scrollToHash = (hash: string, behavior: "smooth" | "instant") => {
      const id = decodeURIComponent(hash.replace(/^#/, ""));
      if (!id) return false;

      const element = document.getElementById(id);
      if (!element) return false;

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const top = targetTop(element);

      gsap.killTweensOf(window);

      const scrollTo = (top: number) => {
        const lenis = lenisRef?.current;
        if (reduceMotion || !lenis) {
          window.scrollTo({ top, behavior: "auto" });
          return;
        }
        lenis.scrollTo(top, {
          immediate: behavior === "instant",
          duration: behavior === "instant" ? 0 : Math.min(1.2, Math.max(0.5, Math.abs(top - window.scrollY) / 1400)),
        });
      };

      scrollTo(top);
      return true;
    };

    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as Element | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href*="#"]');
      if (!anchor || anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;

      const href = anchor.getAttribute("href");
      if (!href) return;

      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname !== window.location.pathname) return;
      if (!url.hash || url.hash === "#") return;

      const id = decodeURIComponent(url.hash.slice(1));
      if (!document.getElementById(id)) return;

      event.preventDefault();

      if (url.hash !== window.location.hash) {
        window.history.pushState(null, "", url.hash);
      }

      scrollToHash(url.hash, "smooth");
      window.dispatchEvent(new Event("skyview:anchor-scroll"));
    };

    const onHashChange = () => {
      scrollToHash(window.location.hash, "instant");
    };

    document.addEventListener("click", onClick);
    window.addEventListener("hashchange", onHashChange);

    let initialTimer = 0;
    let userMoved = false;
    const markMoved = () => {
      userMoved = true;
    };

    const scrollInitialHash = () => {
      if (!window.location.hash) return;
      // Recalculate trigger positions before the initial jump, otherwise
      // images still loading above the target can leave the landing short.
      ScrollTrigger.refresh();
      if (!userMoved) scrollToHash(window.location.hash, "instant");
    };

    if (window.location.hash) {
      window.addEventListener("wheel", markMoved, { passive: true, once: true });
      window.addEventListener("touchstart", markMoved, {
        passive: true,
        once: true,
      });
      window.addEventListener("keydown", markMoved, { once: true });

      initialTimer = window.setTimeout(scrollInitialHash, 120);

      if (document.readyState === "complete") {
        requestAnimationFrame(scrollInitialHash);
      } else {
        window.addEventListener("load", scrollInitialHash, { once: true });
      }
    }

    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("load", scrollInitialHash);
      window.removeEventListener("wheel", markMoved);
      window.removeEventListener("touchstart", markMoved);
      window.removeEventListener("keydown", markMoved);
      window.clearTimeout(initialTimer);
      gsap.killTweensOf(window);
    };
  }, [lenisRef]);

  return null;
}
