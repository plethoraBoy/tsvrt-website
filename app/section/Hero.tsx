"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  MapPin,
  Pause,
  Play,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ButtonLink } from "../components/ui/ButtonLink";
import { AnimeBackdrop } from "../components/anime/AnimeBackdrop";
import { eases } from "@/lib/motion";
import { site } from "@/lib/site";

// The hero is the restaurant's own rooftop film (trimmed to its clean
// tables-and-skyline segment; see docs/WEBSITE_3D_PRODUCTION.md). No
// real-time 3D overlay: a rendered still-life lives in the menu section,
// and the photographs carry the rest.
export default function HeroSection() {
  const [isMuted, setIsMuted] = useState(true);
  // null until playback is known: no autoplay under reduced motion, so the
  // control starts as "play" until the video actually starts.
  const [isPaused, setIsPaused] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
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

  const showPlayIcon = isPaused !== false;

  return (
    <section
      id="home"
      data-gsap="hero"
      data-scene="1"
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

      {/* Twilight grade over the real film: midnight indigo falloff with a
          warm sunset wash at the frame edge, then drawn sky layers. */}
      <div className="absolute inset-0 bg-gradient-to-b from-midnight/85 via-midnight/25 to-midnight/90" aria-hidden="true" />
      <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(10,14,36,0.6),transparent_55%,rgba(230,122,62,0.16))]" aria-hidden="true" />
      <AnimeBackdrop variant="full" petalCount={9} className="z-[4]" />
      <span
        aria-hidden="true"
        className="jp-decorative jp-vertical absolute right-5 top-28 z-[7] hidden text-sm text-white/55 lg:block"
      >
        空の上の夕食
      </span>
      <div className="grain pointer-events-none absolute inset-0 z-[6] opacity-50" aria-hidden="true" />

      <div className="relative z-20 flex min-h-[100svh] flex-col justify-between pt-[72px]">
        <div className="container-x flex flex-1 flex-col justify-end pb-16 pt-14 sm:pb-20">
          <p className="eyebrow text-sunset" data-gsap="hero-eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            <span>The SkyView Rooftop Multicuisine Restaurant</span>
            <span className="text-white/75">/</span>
            <span className="text-white/70">Chennai</span>
          </p>

          <h1
            className="display mt-6 max-w-6xl text-[clamp(2.75rem,10vw,8.25rem)] leading-[0.95] tracking-[-0.02em] text-white"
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

          <p
            className="mt-7 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg"
            data-gsap="hero-copy"
          >
            Five cuisines, one skyline. A rooftop table in Ambattur, Chennai —
            come for golden hour, stay for the lights.
          </p>

          <div
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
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
        </div>

        <div className="container-x pb-7" data-gsap="hero-bar">
          <div className="flex items-center justify-between gap-3 border-t border-white/15 pt-5 sm:gap-5">
            <div className="flex min-w-0 flex-1 flex-col gap-2 text-[9px] font-medium uppercase tracking-[0.14em] text-white/85 min-[360px]:text-[10px] sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-7 sm:gap-y-2 sm:tracking-[0.18em]">
              <span className="flex items-center gap-2.5 min-[360px]:whitespace-nowrap">
                <Clock className="h-3.5 w-3.5 shrink-0 text-sunset" aria-hidden="true" />
                <span className="leading-tight min-[360px]:whitespace-nowrap min-[360px]:leading-none">{site.hoursLabel} · {site.hours}</span>
              </span>
              <span className="flex items-center gap-2.5 min-[360px]:whitespace-nowrap sm:flex">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-sunset" aria-hidden="true" />
                <span className="leading-tight min-[360px]:whitespace-nowrap min-[360px]:leading-none">3rd Floor · Ambattur</span>
              </span>
              <span className="hidden items-center gap-2.5 whitespace-nowrap md:flex">
                <UtensilsCrossed className="h-3.5 w-3.5 shrink-0 text-sunset" aria-hidden="true" />
                <span className="whitespace-nowrap leading-none">Five cuisines</span>
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-5 self-end sm:self-auto">
              <a
                href="#about-us"
                className="hidden min-h-[44px] items-center gap-3 text-[10px] font-medium uppercase tracking-[0.22em] text-white/75 transition-colors hover:text-white sm:flex"
              >
                Scroll to explore
                <span className="block h-8 w-px bg-white/25" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={togglePlayback}
                aria-label={showPlayIcon ? "Play background video" : "Pause background video"}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white transition-colors hover:border-white/40 hover:bg-black/70"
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
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white transition-colors hover:border-white/40 hover:bg-black/70"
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
