"use client";

import dynamic from "next/dynamic";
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
import { FlipWords } from "../components/ui/flip-words";
import { ButtonLink } from "../components/ui/ButtonLink";
import { Magnetic } from "../components/ui/Magnetic";
import { eases } from "@/lib/motion";
import { site } from "@/lib/site";

const restaurantWords = [
  "golden hour",
  "slow dinners",
  "celebrations",
  "late conversations",
];

const RooftopTableScene = dynamic(
  () => import("@/app/components/scene/RooftopTableScene"),
  { ssr: false, loading: () => null },
);

export default function HeroSection() {
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [canRender3d, setCanRender3d] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduceMotion = useReducedMotion();

  // The hero video loops indefinitely, so it needs a pause control, and it
  // must not autoplay for visitors who prefer reduced motion.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !reduceMotion) return;
    video.pause();
    setIsPaused(true);
  }, [reduceMotion]);

  // Do not download or initialise WebGL on phones and narrow tablets.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setCanRender3d(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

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

  return (
    <section
      id="home"
      data-gsap="hero"
      className="relative min-h-[100svh] overflow-hidden bg-[#0c0b09] text-white"
    >
      <video
        ref={videoRef}
        src="/assets/video/TheSkyviewRooftop.mp4"
        poster="/assets/restuarant-img/night_view.jpg"
        autoPlay
        loop
        muted={isMuted}
        playsInline
        preload="metadata"
        width={1920}
        height={1080}
        aria-hidden="true"
        data-gsap="hero-video"
        className="absolute inset-0 h-full w-full object-cover"
      />

      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/35 to-black/90" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-transparent to-black/30" aria-hidden="true" />
      {canRender3d ? (
        <div
          aria-hidden="true"
          className="pointer-events-auto absolute inset-y-[10%] right-[-5%] z-[5] w-[60%] bg-[radial-gradient(ellipse_at_center,rgba(197,145,53,0.12),transparent_65%)] 2xl:right-[1%] 2xl:w-[54%]"
        >
          <RooftopTableScene />
        </div>
      ) : null}
      <div className="grain pointer-events-none absolute inset-0 z-[6] opacity-60" aria-hidden="true" />

      <div className="relative z-20 flex min-h-[100svh] flex-col justify-between pt-[72px]">
        <div className="container-x flex flex-1 flex-col justify-center py-14 sm:py-16">
          <p className="eyebrow text-[#C59135]" data-gsap="hero-eyebrow">
            <span className="eyebrow-line bg-[#C59135]/60" aria-hidden="true" />
            <span>The SkyView Rooftop Multicuisine Restaurant</span>
            <span className="text-white/75">/</span>
            <span className="text-white/70">Chennai</span>
          </p>

          <h1
            className="display mt-6 max-w-5xl text-[clamp(2.5rem,11vw,8.5rem)] leading-[0.92] tracking-[-0.03em] text-white"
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
              <em className="signature not-italic text-[#C59135]">ordinary.</em>
            </span>
          </h1>

          <p
            className="mt-7 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg"
            data-gsap="hero-copy"
          >
            Five cuisines, one skyline. A rooftop table for{" "}
            <FlipWords
              words={restaurantWords}
              className="font-medium text-[#C59135]"
            />{" "}
            in Ambattur, Chennai.
          </p>

          <div
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
            data-gsap="hero-actions"
          >
            <Magnetic>
              <ButtonLink href="#book" className="group px-7">
                Reserve a table
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </ButtonLink>
            </Magnetic>
            <ButtonLink href="#menu" variant="light" className="group px-7">
              Browse the menu
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </ButtonLink>
          </div>
        </div>

        <div className="container-x pb-7" data-gsap="hero-bar">
          <div className="flex items-center justify-between gap-3 border-t border-white/15 pt-5 sm:gap-5">
            <div className="flex min-w-0 flex-1 flex-col gap-2 text-[9px] font-medium uppercase tracking-[0.14em] text-white/80 min-[360px]:text-[10px] sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-7 sm:gap-y-2 sm:tracking-[0.18em]">
              <span className="flex items-center gap-2.5 min-[360px]:whitespace-nowrap">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#C59135]" aria-hidden="true" />
                <span className="leading-tight min-[360px]:whitespace-nowrap min-[360px]:leading-none">{site.hoursLabel} · {site.hours}</span>
              </span>
              <span className="flex items-center gap-2.5 min-[360px]:whitespace-nowrap sm:flex">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C59135]" aria-hidden="true" />
                <span className="leading-tight min-[360px]:whitespace-nowrap min-[360px]:leading-none">3rd Floor · Ambattur</span>
              </span>
              <span className="hidden items-center gap-2.5 whitespace-nowrap md:flex">
                <UtensilsCrossed className="h-3.5 w-3.5 shrink-0 text-[#C59135]" aria-hidden="true" />
                <span className="whitespace-nowrap leading-none">Five cuisines</span>
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-5 self-end sm:self-auto">
              <a
                href="#about-us"
                className="hidden min-h-[44px] items-center gap-3 text-[10px] font-medium uppercase tracking-[0.22em] text-white/75 transition-colors hover:text-white sm:flex"
              >
                Scroll to explore
                <span className="relative block h-8 w-px overflow-hidden bg-white/20" aria-hidden="true">
                  <motion.span
                    className="absolute inset-x-0 top-0 h-3 bg-[#C59135]"
                    animate={reduceMotion ? undefined : { y: [0, 22, 0] }}
                    transition={{ duration: 1.9, repeat: Infinity, ease: "easeInOut" }}
                  />
                </span>
              </a>

              <button
                type="button"
                onClick={togglePlayback}
                aria-label={isPaused ? "Play background video" : "Pause background video"}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white transition-colors hover:border-white/40 hover:bg-black/70"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={isPaused ? "paused" : "playing"}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={eases.quick}
                    className="block"
                  >
                    {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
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
        className="absolute bottom-0 left-0 right-0 z-10 h-px origin-left bg-gradient-to-r from-transparent via-[#C59135]/50 to-transparent"
      />
    </section>
  );
}
