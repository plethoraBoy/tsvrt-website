"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, ArrowUpRight, Clock, MapPin, UtensilsCrossed, Volume2, VolumeX } from "lucide-react";
import { FlipWords } from "../components/ui/flip-words";
import { ButtonLink } from "../components/ui/ButtonLink";
import { Magnetic } from "../components/ui/Magnetic";
import { eases, fadeUp, springs, staggerGroup } from "@/lib/motion";
import { site } from "@/lib/site";

const restaurantWords = [
  "golden hour",
  "slow dinners",
  "celebrations",
  "late conversations",
];

export default function HeroSection() {
  const [isMuted, setIsMuted] = useState(true);
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);

  return (
    <section
      ref={sectionRef}
      id="home"
      className="relative min-h-[100svh] overflow-hidden bg-[#0c0b09] text-white"
    >
      <motion.video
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
        style={reduceMotion ? undefined : { y: backgroundY, scale: 1.08 }}
        className="absolute inset-0 h-full w-full object-cover"
      />

      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/35 to-black/90" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-transparent to-black/30" aria-hidden="true" />
      <div className="grain pointer-events-none absolute inset-0 z-[2] opacity-60" aria-hidden="true" />

      <div className="relative z-20 flex min-h-[100svh] flex-col justify-between pt-[72px]">
        <motion.div
          className="container-x flex flex-1 flex-col justify-center py-14 sm:py-16"
          variants={staggerGroup(0.1, 0.15)}
          initial="hidden"
          animate="visible"
        >
          <motion.p variants={fadeUp} className="eyebrow text-[#e8cb8c]">
            <span className="eyebrow-line bg-[#e8cb8c]/60" aria-hidden="true" />
            <span>The SkyView Rooftop</span>
            <span className="text-white/75">/</span>
            <span className="text-white/70">Chennai</span>
          </motion.p>

          <motion.h1
            variants={fadeUp}
            className="display mt-6 max-w-5xl text-[clamp(3rem,9.5vw,8.5rem)] leading-[0.9] tracking-[-0.03em] text-white"
          >
            <span className="sr-only">
              The SkyView Rooftop Multicuisine Restaurant —{" "}
            </span>
            Dining above
            <span className="block">
              the{" "}
              <em className="signature not-signature not-italic text-[#e8cb8c]">ordinary.</em>
            </span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="mt-7 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg"
          >
            Five cuisines, one skyline. A rooftop table for{" "}
            <FlipWords
              words={restaurantWords}
              className="font-medium text-[#e8cb8c]"
            />{" "}
            in Ambattur, Chennai.
          </motion.p>

          <motion.div
            variants={fadeUp}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Magnetic>
              <ButtonLink href="#book" className="group px-7">
                Reserve a table
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </ButtonLink>
            </Magnetic>
            <ButtonLink href="#menu" variant="light" className="group px-7">
              Explore the menu
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </ButtonLink>
          </motion.div>
        </motion.div>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={0.55}
          className="container-x pb-7"
        >
          <div className="flex flex-col gap-5 border-t border-white/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-x-7 gap-y-2.5 text-[10px] font-medium uppercase tracking-[0.18em] text-white/80">
              <span className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-[#e8cb8c]" aria-hidden="true" />
                {site.hoursLabel} · {site.hours}
              </span>
              <span className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#e8cb8c]" aria-hidden="true" />
                3rd Floor · Ambattur
              </span>
              <span className="hidden items-center gap-2 md:flex">
                <UtensilsCrossed className="h-3.5 w-3.5 text-[#e8cb8c]" aria-hidden="true" />
                Five cuisines
              </span>
            </div>

            <div className="flex items-center justify-between gap-5 sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  const target = document.querySelector("#about-us");
                  target?.scrollIntoView({
                    behavior: reduceMotion ? "auto" : "smooth",
                    block: "start",
                  });
                }}
                className="hidden min-h-[44px] items-center gap-3 text-[10px] font-medium uppercase tracking-[0.22em] text-white/75 transition-colors hover:text-white sm:flex"
              >
                Scroll to explore
                <span className="relative block h-8 w-px overflow-hidden bg-white/20" aria-hidden="true">
                  <motion.span
                    className="absolute inset-x-0 top-0 h-3 bg-[#e8cb8c]"
                    animate={reduceMotion ? undefined : { y: [0, 22, 0] }}
                    transition={{ duration: 1.9, repeat: Infinity, ease: "easeInOut" }}
                  />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((muted) => !muted)}
                aria-label={isMuted ? "Unmute background video" : "Mute background video"}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur-md transition-colors hover:border-white/40 hover:bg-black/55"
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
        </motion.div>
      </div>

      <motion.div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 z-10 h-px bg-gradient-to-r from-transparent via-[#e8cb8c]/50 to-transparent"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ ...springs.gentle, delay: 0.8 }}
      />
    </section>
  );
}
