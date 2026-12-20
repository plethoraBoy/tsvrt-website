"use client";

import { useEffect, useLayoutEffect } from "react";
import { gsap, registerGsap, ScrollTrigger, SplitText } from "@/lib/gsap";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const numberFrom = (value: string | undefined, fallback: number) => {
  const parsed = Number.parseFloat(value ?? "");
  return Number.isFinite(parsed) ? parsed : fallback;
};

const isAboveViewport = (element: Element) =>
  element.getBoundingClientRect().bottom <= 0;

const isNearViewport = (element: Element, threshold = 0.9) =>
  element.getBoundingClientRect().top < window.innerHeight * threshold;

const elementChildren = (group: HTMLElement) =>
  Array.from(group.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement,
  );

/**
 * The single GSAP controller for the home page.
 *
 * Safety rules:
 * - Nothing is hidden by CSS. Start states are applied by JavaScript only.
 * - Elements already above the viewport are never hidden, so deep links and
 *   scroll restoration cannot leave a section blank.
 * - Everything is built inside `gsap.matchMedia()` + `gsap.context()` and every
 *   trigger, split, tween and pointer listener is reverted on breakpoint change
 *   or unmount.
 * - Only transform, opacity, clip-path and filter are animated.
 */
export function GsapExperience() {
  useIsomorphicLayoutEffect(() => {
    registerGsap();
    if (typeof window === "undefined") return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const media = gsap.matchMedia();
    let refreshTimer = 0;
    let disposed = false;

    const scheduleRefresh = (delay = 160) => {
      if (disposed) return;
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        if (!disposed) ScrollTrigger.refresh();
      }, delay);
    };

    const build = (mobile: boolean) => {
      const splits: SplitText[] = [];
      const pointerCleanups: Array<() => void> = [];

      let ctx: gsap.Context | null = null;

      const animateSequence = (
        group: HTMLElement,
        options: {
          distance?: number;
          stagger?: number;
          scale?: number;
          threshold?: number;
        } = {},
      ) => {
        const children = elementChildren(group);
        if (!children.length || isAboveViewport(group)) return;

        const distance = options.distance ?? (mobile ? 18 : 26);
        const stagger = options.stagger ?? (mobile ? 0.045 : 0.065);
        const from: gsap.TweenVars = { autoAlpha: 0, y: distance };
        const to: gsap.TweenVars = {
          autoAlpha: 1,
          y: 0,
          duration: mobile ? 0.65 : 0.8,
          stagger,
          ease: "power3.out",
          overwrite: "auto",
          clearProps: "transform,opacity,visibility",
        };

        if (options.scale) {
          from.scale = options.scale;
          to.scale = 1;
        }

        if (isNearViewport(group, options.threshold)) {
          gsap.fromTo(children, from, to);
          return;
        }

        gsap.set(children, from);
        ScrollTrigger.create({
          trigger: group,
          start: mobile ? "top 94%" : "top 88%",
          once: true,
          onEnter: () => gsap.to(children, to),
        });
      };

      try {
        ctx = gsap.context(() => {
          /* ---------------------------------------------------------------- */
          /* Hero                                                            */
          /* ---------------------------------------------------------------- */
          const hero = document.querySelector<HTMLElement>('[data-gsap="hero"]');

          if (hero) {
            const video = hero.querySelector<HTMLVideoElement>(
              '[data-gsap="hero-video"]',
            );
            const lines = Array.from(
              hero.querySelectorAll<HTMLElement>('[data-gsap="hero-line"]'),
            );
            const eyebrow = hero.querySelector<HTMLElement>(
              '[data-gsap="hero-eyebrow"]',
            );
            const copy = hero.querySelector<HTMLElement>('[data-gsap="hero-copy"]');
            const actions = hero.querySelector<HTMLElement>(
              '[data-gsap="hero-actions"]',
            );
            const bar = hero.querySelector<HTMLElement>('[data-gsap="hero-bar"]');
            const rule = hero.querySelector<HTMLElement>('[data-gsap="hero-rule"]');
            const content = [eyebrow, copy, actions, bar].filter(
              (element): element is HTMLElement => element instanceof HTMLElement,
            );

            if (content.length) {
              gsap.set(content, { autoAlpha: 0, y: mobile ? 16 : 24 });
            }
            if (lines.length) {
              gsap.set(lines, {
                autoAlpha: 0,
                yPercent: mobile ? 55 : 75,
                rotate: mobile ? 0.3 : 0.8,
              });
            }
            if (video) {
              gsap.set(video, {
                autoAlpha: 0,
                scale: 1.06,
                transformOrigin: "center center",
              });
            }
            if (rule) {
              gsap.set(rule, { scaleX: 0, transformOrigin: "left center" });
            }

            const timeline = gsap.timeline({
              defaults: { ease: "power3.out" },
              delay: 0.08,
              onComplete: () => {
                gsap.set(content, { clearProps: "all" });
                gsap.set(lines, { clearProps: "all" });
                if (rule) gsap.set(rule, { clearProps: "all" });
              },
            });

            if (video) {
              timeline.to(
                video,
                { autoAlpha: 1, duration: 1.1, ease: "power2.out" },
                0,
              );
            }
            if (eyebrow) {
              timeline.to(eyebrow, { autoAlpha: 1, y: 0, duration: 0.75 }, 0.1);
            }
            if (lines.length) {
              timeline.to(
                lines,
                {
                  autoAlpha: 1,
                  yPercent: 0,
                  rotate: 0,
                  duration: mobile ? 0.85 : 1.05,
                  stagger: 0.1,
                  ease: "expo.out",
                },
                0.16,
              );
            }
            if (copy) {
              timeline.to(copy, { autoAlpha: 1, y: 0, duration: 0.85 }, 0.42);
            }
            if (actions) {
              timeline.to(actions, { autoAlpha: 1, y: 0, duration: 0.85 }, 0.52);
            }
            if (bar) {
              timeline.to(bar, { autoAlpha: 1, y: 0, duration: 0.85 }, 0.62);
            }
            if (rule) {
              timeline.to(
                rule,
                { scaleX: 1, duration: 1.15, ease: "power2.inOut" },
                0.66,
              );
            }

            // Parallax is desktop-only and keeps the scaled video covering the
            // hero box. The scale is intentionally left in place.
            if (video && !mobile) {
              gsap.to(video, {
                yPercent: 3,
                ease: "none",
                scrollTrigger: {
                  trigger: hero,
                  start: "top top",
                  end: "bottom top",
                  scrub: true,
                },
              });
            }
          }

          /* ---------------------------------------------------------------- */
          /* Ticker                                                           */
          /* ---------------------------------------------------------------- */
          const ticker = document.querySelector<HTMLElement>(
            '[data-gsap="ticker"]',
          );
          if (ticker && !isAboveViewport(ticker)) {
            const tween = {
              clipPath: "inset(0 0% 0 0)",
              duration: 1.05,
              ease: "power2.inOut",
              overwrite: "auto" as const,
              onComplete: () => gsap.set(ticker, { clearProps: "clipPath" }),
            };
            if (isNearViewport(ticker, 0.96)) {
              gsap.fromTo(ticker, { clipPath: "inset(0 100% 0 0)" }, tween);
            } else {
              gsap.set(ticker, { clipPath: "inset(0 100% 0 0)" });
              ScrollTrigger.create({
                trigger: ticker,
                start: "top 96%",
                once: true,
                onEnter: () => gsap.to(ticker, tween),
              });
            }
          }

          /* ---------------------------------------------------------------- */
          /* Section headings with word reveals                              */
          /* ---------------------------------------------------------------- */
          document
            .querySelectorAll<HTMLElement>('[data-gsap="heading"]')
            .forEach((root) => {
              if (isAboveViewport(root)) return;

              const title = root.querySelector<HTMLElement>(
                '[data-gsap="heading-title"]',
              );
              const eyebrow = root.querySelector<HTMLElement>(
                '[data-gsap="heading-eyebrow"]',
              );
              const rule = root.querySelector<HTMLElement>(
                '[data-gsap="heading-rule"]',
              );
              const description = root.querySelector<HTMLElement>(
                '[data-gsap="heading-copy"]',
              );
              const inView = isNearViewport(
                root,
                mobile ? 0.94 : 0.88,
              );

              let split: SplitText | null = null;
              if (title) {
                try {
                  split = SplitText.create(title, {
                    type: "words",
                    aria: "auto",
                  });
                  splits.push(split);
                } catch {
                  split = null;
                }
              }

              const words =
                split && split.words.length > 0 ? split.words : title ? [title] : [];
              const timeline = gsap.timeline({
                defaults: { ease: "power3.out" },
                delay: inView ? 0.04 : 0,
                scrollTrigger: inView
                  ? undefined
                  : {
                      trigger: root,
                      start: mobile ? "top 94%" : "top 88%",
                      once: true,
                    },
              });

              if (eyebrow) {
                timeline.from(
                  eyebrow,
                  {
                    autoAlpha: 0,
                    x: mobile ? -8 : -14,
                    duration: 0.65,
                  },
                  0,
                );
              }
              if (rule) {
                timeline.from(
                  rule,
                  {
                    scaleX: 0,
                    transformOrigin: "left center",
                    duration: mobile ? 0.7 : 0.95,
                    ease: "power3.inOut",
                  },
                  0,
                );
              }
              if (words.length) {
                timeline.from(
                  words,
                  {
                    autoAlpha: 0,
                    yPercent: mobile ? 55 : 70,
                    rotate: mobile ? 0.3 : 0.7,
                    duration: mobile ? 0.72 : 0.85,
                    stagger: mobile ? 0.016 : 0.03,
                    ease: "expo.out",
                  },
                  0.06,
                );
              }
              if (description) {
                timeline.from(
                  description,
                  { autoAlpha: 0, y: 16, duration: 0.75 },
                  0.24,
                );
              }
            });

          /* ---------------------------------------------------------------- */
          /* Reveal wrappers                                                  */
          /* ---------------------------------------------------------------- */
          document
            .querySelectorAll<HTMLElement>('[data-gsap="reveal"]')
            .forEach((element) => {
              if (isAboveViewport(element)) return;

              const variant = element.dataset.variant ?? "fade-up";
              const delay = Math.min(
                0.5,
                Math.max(0, numberFrom(element.dataset.delay, 0)),
              );
              const from: gsap.TweenVars = { autoAlpha: 0 };
              const to: gsap.TweenVars = {
                autoAlpha: 1,
                x: 0,
                y: 0,
                scale: 1,
                duration: mobile ? 0.7 : 0.88,
                delay,
                ease: "power3.out",
                overwrite: "auto",
                clearProps: "transform,opacity,visibility,clipPath",
              };

              if (variant === "fade-up") from.y = mobile ? 18 : 28;
              if (variant === "slide-left") from.x = mobile ? -22 : -42;
              if (variant === "slide-right") from.x = mobile ? 22 : 42;
              if (variant === "scale") {
                from.scale = 0.97;
                from.y = 10;
              }
              if (variant === "clip-up") {
                from.y = 16;
                from.clipPath = "inset(10% 0 0 0 round 1.25rem)";
                to.clipPath = "inset(0% 0 0 0 round 1.25rem)";
              }

              if (isNearViewport(element)) {
                gsap.fromTo(element, from, to);
                return;
              }

              gsap.set(element, from);
              ScrollTrigger.create({
                trigger: element,
                start: mobile ? "top 94%" : "top 88%",
                once: true,
                onEnter: () => gsap.to(element, to),
              });
            });

          /* ---------------------------------------------------------------- */
          /* Sequential groups: notes, cards, chips, rails                   */
          /* ---------------------------------------------------------------- */
          document
            .querySelectorAll<HTMLElement>('[data-gsap="stagger"]')
            .forEach((group) => {
              animateSequence(group, {
                distance: numberFrom(group.dataset.y, mobile ? 18 : 26),
                stagger: numberFrom(
                  group.dataset.stagger,
                  mobile ? 0.045 : 0.065,
                ),
              });
            });

          document
            .querySelectorAll<HTMLElement>('[data-gsap="cards"]')
            .forEach((group) => {
              animateSequence(group, {
                distance: mobile ? 18 : 26,
                stagger: mobile ? 0.045 : 0.07,
                scale: 0.985,
              });
            });

          document
            .querySelectorAll<HTMLElement>('[data-gsap="chips"]')
            .forEach((group) => {
              animateSequence(group, {
                distance: 10,
                stagger: 0.035,
                threshold: 0.95,
              });
            });

          document
            .querySelectorAll<HTMLElement>('[data-gsap="rail"]')
            .forEach((rail) => {
              animateSequence(rail, {
                distance: mobile ? 16 : 22,
                stagger: mobile ? 0.05 : 0.075,
              });
            });

          /* ---------------------------------------------------------------- */
          /* Image clip reveals                                              */
          /* ---------------------------------------------------------------- */
          document
            .querySelectorAll<HTMLElement>('[data-gsap="media"]')
            .forEach((element) => {
              if (isAboveViewport(element)) return;

              const from: gsap.TweenVars = {
                clipPath: "inset(8% 6% 8% 6%)",
                scale: 1.045,
                autoAlpha: 0.86,
                transformOrigin: "center center",
              };
              const to: gsap.TweenVars = {
                clipPath: "inset(0% 0% 0% 0%)",
                scale: 1,
                autoAlpha: 1,
                duration: mobile ? 0.85 : 1.1,
                ease: "expo.out",
                overwrite: "auto",
                clearProps: "clipPath,transform,opacity,visibility",
              };

              if (isNearViewport(element)) {
                gsap.fromTo(element, from, to);
                return;
              }

              gsap.set(element, from);
              ScrollTrigger.create({
                trigger: element,
                start: mobile ? "top 94%" : "top 88%",
                once: true,
                onEnter: () => gsap.to(element, to),
              });
            });

          /* ---------------------------------------------------------------- */
          /* Scrubbed image parallax                                         */
          /* ---------------------------------------------------------------- */
          document
            .querySelectorAll<HTMLElement>('[data-gsap="parallax"]')
            .forEach((element) => {
              const travel = Math.max(
                0,
                numberFrom(element.dataset.y, 40),
              ) / 2;

              gsap.fromTo(
                element,
                { y: -travel },
                {
                  y: travel,
                  ease: "none",
                  scrollTrigger: {
                    trigger: element.parentElement ?? element,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: mobile ? 0.5 : 1,
                  },
                },
              );
            });

          /* ---------------------------------------------------------------- */
          /* Magnetic primary actions (pointer devices only)                 */
          /* ---------------------------------------------------------------- */
          if (!mobile) {
            const targets = Array.from(
              document.querySelectorAll<HTMLElement>(
                "a.btn-primary, a.btn-secondary, a.btn-light, a.btn-solid-light, " +
                  "button.btn-primary, button.btn-secondary, button.btn-light, button.btn-solid-light",
              ),
            ).filter(
              (element) =>
                !element.closest("[data-gsap-magnetic-ignore]") &&
                !element.hasAttribute("disabled"),
            );

            targets.forEach((element) => {
              const xTo = gsap.quickTo(element, "x", {
                duration: 0.45,
                ease: "power3.out",
              });
              const yTo = gsap.quickTo(element, "y", {
                duration: 0.45,
                ease: "power3.out",
              });

              const onMove = (event: PointerEvent) => {
                const rect = element.getBoundingClientRect();
                xTo((event.clientX - rect.left - rect.width / 2) * 0.16);
                yTo((event.clientY - rect.top - rect.height / 2) * 0.22);
              };
              const onLeave = () => {
                xTo(0);
                yTo(0);
              };
              const onDown = () => {
                gsap.to(element, {
                  scale: 0.97,
                  duration: 0.12,
                  ease: "power2.out",
                  overwrite: "auto",
                });
              };
              const onUp = () => {
                gsap.to(element, {
                  scale: 1,
                  duration: 0.26,
                  ease: "power2.out",
                  clearProps: "scale",
                  overwrite: "auto",
                });
              };

              element.addEventListener("pointermove", onMove);
              element.addEventListener("pointerleave", onLeave);
              element.addEventListener("pointerdown", onDown);
              element.addEventListener("pointerup", onUp);
              element.addEventListener("pointercancel", onUp);

              pointerCleanups.push(() => {
                element.removeEventListener("pointermove", onMove);
                element.removeEventListener("pointerleave", onLeave);
                element.removeEventListener("pointerdown", onDown);
                element.removeEventListener("pointerup", onUp);
                element.removeEventListener("pointercancel", onUp);
                gsap.killTweensOf(element);
              });
            });
          }
        }, document.body);
      } catch (error) {
        // Never leave the page with hidden content if a plugin or browser API
        // fails. This fallback is deliberately aggressive: visible wins.
        console.error("[skyview:gsap] animation setup failed", error);
        pointerCleanups.forEach((cleanup) => cleanup());
        splits.forEach((split) => split.revert());
        ctx?.revert();
        gsap.set(document.querySelectorAll("[data-gsap]"), {
          clearProps: "all",
        });
        return () => {};
      }

      return () => {
        pointerCleanups.forEach((cleanup) => cleanup());
        ctx?.revert();
        splits.forEach((split) => split.revert());
      };
    };

    media.add(
      "(prefers-reduced-motion: no-preference) and (min-width: 1024px)",
      () => build(false),
    );
    media.add(
      "(prefers-reduced-motion: no-preference) and (max-width: 1023px)",
      () => build(true),
    );

    if (document.readyState === "complete") {
      scheduleRefresh(80);
    } else {
      window.addEventListener("load", () => scheduleRefresh(80), { once: true });
    }

    document.fonts?.ready.then(() => scheduleRefresh(80)).catch(() => {});

    const pendingImages = Array.from(document.images).filter(
      (image) => !image.complete,
    );
    const imageCleanups: Array<() => void> = [];
    if (pendingImages.length) {
      let remaining = pendingImages.length;
      const imageDone = () => {
        remaining -= 1;
        if (remaining <= 0) scheduleRefresh(100);
      };
      pendingImages.forEach((image) => {
        image.addEventListener("load", imageDone, { once: true });
        image.addEventListener("error", imageDone, { once: true });
        imageCleanups.push(() => {
          image.removeEventListener("load", imageDone);
          image.removeEventListener("error", imageDone);
        });
      });
    }

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => scheduleRefresh(180))
        : null;
    resizeObserver?.observe(document.body);

    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      gsap.ticker.wake();
      scheduleRefresh(40);
      scheduleRefresh(220);
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onVisibility);

    // Failsafe: never leave visible content hidden if GSAP/rAF is throttled.
    const failsafeTimer = window.setTimeout(() => {
      if (disposed) return;
      const heroHidden = Array.from(
        document.querySelectorAll<HTMLElement>(
          '[data-gsap="hero-line"], [data-gsap="hero-eyebrow"], [data-gsap="hero-copy"], [data-gsap="hero-actions"], [data-gsap="hero-bar"], [data-gsap="hero-video"], [data-gsap="ticker"]',
        ),
      ).some((el) => {
        const s = getComputedStyle(el);
        return s.visibility === "hidden" || Number(s.opacity) === 0;
      });

      if (heroHidden) {
        gsap.set(
          document.querySelectorAll(
            '[data-gsap="hero"] [data-gsap], [data-gsap="ticker"]',
          ),
          { clearProps: "opacity,visibility,transform,clipPath,filter" },
        );
      }
    }, 2800);

    scheduleRefresh(60);

    return () => {
      disposed = true;
      window.clearTimeout(refreshTimer);
      window.clearTimeout(failsafeTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onVisibility);
      resizeObserver?.disconnect();
      imageCleanups.forEach((cleanup) => cleanup());
      media.revert();
    };
  }, []);

  return null;
}
