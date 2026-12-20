"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ButtonLink } from "../components/ui/ButtonLink";
import { AnimeBackdrop } from "../components/anime/AnimeBackdrop";
import { SkyClock } from "../components/sky/SkyClock";
import { StarField } from "../components/sky/StarField";
import { eases } from "@/lib/motion";
import { site } from "@/lib/site";

// The hero is the restaurant's own rooftop film (trimmed to its clean
// tables-and-skyline segment; see docs/WEBSITE_3D_PRODUCTION.md). The
// composition is a poster: register lines, oversized display type and a
// control bar, all over the film.
export default function HeroSection() {
  const [isMuted, setIsMuted] = useState(true);
  // null until playback is known: no autoplay under reduced motion, so the
  // control starts as "play" until the video actually starts.
  const [isPaused, setIsPaused] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  // The hero video loops indefinitely, so it needs a pause control, and it
  // must not autoplay for visitors who prefer reduced motion. Playback is
  // driven here rather than with autoPlay so a pause cannot be undone by the
  // browser starting the video later.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (reduceMotion) {
      video.pause();
      return;
    }
    video
      .play()
      .then(() => setIsPaused(false))
      .catch(() => {});
  }, [reduceMotion]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video
        .play()
        .then(() => setIsPaused(false))
        .catch(() => {});
    } else {
      video.pause();
      setIsPaused(true);
    }
  };

  // A soft searchlight follows the pointer across the poster. Mouse only;
  // touch and reduced-motion visitors keep the static warm wash.
  const trackPointer = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || reduceMotion) return;
    const glow = glowRef.current;
    if (!glow) return;
    const rect = event.currentTarget.getBoundingClientRect();
    glow.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    glow.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  const showPlayIcon = isPaused !== false;

  return (
    <section
      id="home"
      data-gsap="hero"
      onPointerMove={trackPointer}
      className="relative min-h-[100svh] overflow-hidden bg-midnight text-white"
    >
      <video
        ref={videoRef}
        src="/assets/video/TheSkyviewRooftop.mp4"
        poster="/assets/restuarant-img/hero-poster.jpg"
        loop
        muted={isMuted}
        playsInline
        preload="metadata"
        width={1920}
        height={816}
        aria-hidden="true"
        data-gsap="hero-video"
        className="photo-grade absolute inset-0 h-full w-full object-cover"
      />

      {/* Twilight grade over the real film, then a warm horizon and the
          pointer searchlight. */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-midnight/85 via-midnight/35 to-midnight/95"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(120%_85%_at_50%_108%,rgba(232,128,66,0.26),transparent_58%)]"
        aria-hidden="true"
      />
      <div
        ref={glowRef}
        aria-hidden="true"
        className="absolute inset-0 opacity-70 transition-opacity duration-500 [background:radial-gradient(520px_circle_at_var(--mx,72%)_var(--my,26%),rgba(232,128,66,0.18),transparent_65%)]"
      />
      <StarField className="absolute inset-0 z-[3]" />
      <AnimeBackdrop variant="full" petalCount={8} className="z-[4]" />
      <span
        aria-hidden="true"
        className="jp-decorative jp-vertical absolute right-5 top-32 z-[7] hidden text-sm text-white/50 lg:block"
      >
        空の上の夕食
      </span>
      <div
        className="grain pointer-events-none absolute inset-0 z-[6] opacity-50"
        aria-hidden="true"
      />

      <div className="relative z-20 flex min-h-[100svh] flex-col pt-[72px]">
        {/* Poster register */}
        <div className="container-x flex items-center justify-between gap-6 border-b border-white/15 py-3.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/70">
            The SkyView Rooftop
          </p>
          <p className="hidden text-[10px] font-medium uppercase tracking-[0.24em] text-white/45 md:block">
            Multicuisine · Rooftop · Chennai
          </p>
          <SkyClock className="text-white/80" />
        </div>

        <div className="container-x flex flex-1 flex-col justify-end pb-8 pt-14 sm:pb-10">
          <p className="eyebrow text-sunset" data-gsap="hero-eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            <span>Five cuisines, one skyline</span>
            <span className="hidden text-white/40 sm:inline">/</span>
            <span className="hidden text-white/70 sm:inline">Ambattur</span>
          </p>

          <h1
            className="display mt-5 text-[clamp(2.4rem,10.4vw,8.75rem)] leading-[0.88] tracking-[-0.03em] text-white"
            data-gsap="hero-title"
          >
            <span className="sr-only">
              The SkyView Rooftop Multicuisine Restaurant,{" "}
            </span>
            <span className="block" data-gsap="hero-line">
              Dining above
            </span>
            <span className="block" data-gsap="hero-line">
              the{" "}
              <em className="signature not-italic text-sunset">ordinary.</em>
            </span>
          </h1>

          <div className="mt-9 grid gap-7 border-t border-white/15 pt-7 sm:mt-11 lg:grid-cols-12 lg:items-end lg:gap-8">
            <p
              className="max-w-md text-sm leading-relaxed text-white/75 sm:text-base lg:col-span-5"
              data-gsap="hero-copy"
            >
              Five cuisines, one skyline. A rooftop table in Ambattur, Chennai.
              Come for golden hour, stay for the lights.
            </p>

            <div
              className="flex flex-col gap-3 sm:flex-row lg:col-span-4"
              data-gsap="hero-actions"
            >
              <ButtonLink href="#book" className="group px-7">
                Reserve a table
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </ButtonLink>
              <ButtonLink href="#menu" variant="light" className="group px-7">
                Browse the menu
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </ButtonLink>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 lg:col-span-3">
              <div>
                <dt className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">
                  Open daily
                </dt>
                <dd className="mt-1.5 text-sm text-white/85">
                  <span className="whitespace-nowrap">{site.hoursRange.opensAt}</span>{" "}
                  <span className="text-white/45">–</span>{" "}
                  <span className="whitespace-nowrap">{site.hoursRange.closesAt}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/45">
                  Find us
                </dt>
                <dd className="mt-1.5 text-sm leading-snug text-white/85">
                  3rd Floor · Ambattur
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="container-x" data-gsap="hero-bar">
          <div className="flex items-center justify-between gap-3 border-t border-white/15 py-4">
            <a
              href="#about-us"
              className="group flex min-h-[44px] items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70 transition-colors hover:text-white"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25">
                <ArrowDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-y-0.5" />
              </span>
              <span className="hidden sm:block">Scroll to explore</span>
              <span className="sm:hidden">Scroll</span>
            </a>

            <p className="hidden text-[10px] uppercase tracking-[0.2em] text-white/35 sm:block">
              13°07′N 80°09′E · Chennai, IN
            </p>

            <div className="flex items-center gap-2">
              <span className="mr-1 hidden text-[9px] font-semibold uppercase tracking-[0.22em] text-white/40 sm:block">
                Film
              </span>
              <button
                type="button"
                onClick={togglePlayback}
                aria-label={showPlayIcon ? "Play background video" : "Pause background video"}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white transition-colors hover:border-white/40 hover:bg-black/70"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={showPlayIcon ? "paused" : "playing"}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={eases.quick}
                    className="block"
                  >
                    {showPlayIcon ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  </motion.span>
                </AnimatePresence>
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((muted) => !muted)}
                aria-label={isMuted ? "Unmute background video" : "Mute background video"}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white transition-colors hover:border-white/40 hover:bg-black/70"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={isMuted ? "muted" : "unmuted"}
                    initial={{ opacity: 0, scale: 0.7, rotate: -25 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.7, rotate: 25 }}
                    transition={eases.quick}
                    className="block"
                  >
                    {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </motion.span>
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        data-gsap="hero-rule"
        className="absolute bottom-0 left-0 right-0 z-10 h-px origin-left bg-gradient-to-r from-transparent via-sunset/50 to-transparent"
      />
    </section>
  );
}
