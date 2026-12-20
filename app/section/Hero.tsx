"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowDown,
  ArrowUpRight,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ButtonLink } from "../components/ui/ButtonLink";
import { eases } from "@/lib/motion";
import { site } from "@/lib/site";

// WebGL atmosphere, loaded client-side only so the film paints first.
const ChampagneDust = dynamic(
  () => import("../components/webgl/ChampagneDust").then((mod) => mod.ChampagneDust),
  { ssr: false },
);

// A cinematic opening: the restaurant's own rooftop film, graded warm and
// held under a quiet editorial masthead. No decorative overlays compete with
// the footage; the typography does the work.
export default function HeroSection() {
  const [isMuted, setIsMuted] = useState(true);
  // null until playback is known: no autoplay under reduced motion, so the
  // control starts as "play" until the video actually starts.
  const [isPaused, setIsPaused] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduceMotion = useReducedMotion();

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

      {/* Warm cinematic grade: deep top and bottom, a low amber horizon. */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#0B0A08]/90 via-[#0B0A08]/40 to-[#0B0A08]/95"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(130%_90%_at_50%_115%,rgba(200,169,110,0.2),transparent_60%)]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#0B0A08] via-transparent to-transparent"
        aria-hidden="true"
      />

      {/* WebGL: champagne dust in the light. Desktop only to protect phones. */}
      <ChampagneDust className="pointer-events-none absolute inset-0 z-[5] hidden md:block" />

      <div className="relative z-20 flex min-h-[100svh] flex-col pt-[80px]">
        {/* Register line */}
        <div className="container-x flex items-center justify-between gap-6 border-b border-white/10 py-4 text-[9px] font-medium uppercase tracking-[0.34em] text-white/50">
          <span>Rooftop dining</span>
          <span className="hidden md:block">Ambattur · Chennai</span>
          <span className="tabular-nums">
            {site.hoursRange.opensAt} – {site.hoursRange.closesAt}
          </span>
        </div>

        <div className="container-x flex flex-1 flex-col justify-end pb-12 pt-24 sm:pb-16 sm:pt-28">
          <p className="eyebrow text-brass-ink" data-gsap="hero-eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            <span>Multicuisine rooftop · Chennai</span>
          </p>

          <h1
            className="display mt-7 max-w-[16ch] text-[clamp(3rem,9.4vw,8.25rem)] leading-[0.9] tracking-[-0.02em] text-white"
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
              <em className="signature font-normal text-brass-ink">ordinary.</em>
            </span>
          </h1>

          <div className="mt-10 grid gap-8 border-t border-white/15 pt-8 sm:mt-12 lg:grid-cols-12 lg:items-center lg:gap-10">
            <p
              className="max-w-sm text-sm font-light leading-[1.9] text-white/70 lg:col-span-6"
              data-gsap="hero-copy"
            >
              Five cuisines, one skyline. A rooftop table above Ambattur, open
              from noon until late — come for golden hour, stay for the lights.
            </p>

            <div
              className="flex flex-col items-start gap-5 sm:flex-row sm:items-center lg:col-span-6 lg:justify-end"
              data-gsap="hero-actions"
            >
              <ButtonLink href="#book" className="group border-brass bg-brass text-onbrass">
                Reserve a table
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </ButtonLink>
              <a
                href="#menu"
                className="link-underline inline-flex min-h-[44px] items-center text-[10px] font-medium uppercase tracking-[0.24em] text-white/80 transition-colors duration-500 hover:text-white"
              >
                Discover the menu
              </a>
            </div>
          </div>
        </div>

        <div className="container-x" data-gsap="hero-bar">
          <div className="flex items-center justify-between gap-4 border-t border-white/15 py-4">
            <a
              href="#about-us"
              className="group flex min-h-[44px] items-center gap-3 text-[9px] font-medium uppercase tracking-[0.28em] text-white/60 transition-colors hover:text-white"
            >
              <ArrowDown className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-y-0.5" />
              Scroll
            </a>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlayback}
                aria-label={showPlayIcon ? "Play background video" : "Pause background video"}
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-white/20 text-white transition-colors duration-500 hover:border-white/60"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={showPlayIcon ? "paused" : "playing"}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={eases.quick}
                    className="block"
                  >
                    {showPlayIcon ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                  </motion.span>
                </AnimatePresence>
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((muted) => !muted)}
                aria-label={isMuted ? "Unmute background video" : "Mute background video"}
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-white/20 text-white transition-colors duration-500 hover:border-white/60"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={isMuted ? "muted" : "unmuted"}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={eases.quick}
                    className="block"
                  >
                    {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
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
        className="absolute bottom-0 left-0 right-0 z-10 h-px origin-left bg-white/20"
      />
    </section>
  );
}
