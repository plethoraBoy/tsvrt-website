"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { Volume2, VolumeX, ChevronDown } from "lucide-react";
import { FlipWords } from "../components/ui/flip-words";
import { MotionButton, MotionLink } from "../components/motion/Pressable";
import { eases, fadeUp, springs, staggerGroup } from "@/lib/motion";

const restaurantWords: string[] = [
  "Exquisite dining",
  "Delicious cuisine",
  "Gourmet dishes",
  "Fine dining",
  "Culinary artistry",
];

const HeroSection: React.FC = () => {
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "16%"]);

  return (
    <section
      ref={sectionRef}
      id="home"
      className="relative w-full min-h-[100svh] overflow-hidden"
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
        style={reduceMotion ? undefined : { y: backgroundY, scale: 1.1 }}
        className="absolute inset-0 h-full w-full object-cover"
      />

      <div className="absolute inset-0 z-10 bg-gradient-to-b from-black/75 via-black/35 to-black/85" />
      <div className="absolute inset-0 z-10 bg-gradient-to-r from-black/45 via-transparent to-black/45" />

      <motion.div
        className="relative z-20 flex min-h-[100svh] flex-col items-center justify-center px-5 pb-20 pt-28 sm:px-8"
        variants={staggerGroup(0.12, 0.1)}
        initial="hidden"
        animate="visible"
      >
        <div className="mx-auto w-full max-w-4xl rounded-3xl px-2 py-6 text-center sm:px-6 md:py-10">
          <motion.div variants={fadeUp} className="mb-7 md:mb-9">
            <Image
              src="/assets/images/logo-white.png"
              alt="The SkyView Rooftop logo"
              width={192}
              height={192}
              priority
              className="mx-auto h-auto w-28 drop-shadow-2xl sm:w-36 lg:w-44"
            />
          </motion.div>

          <motion.h1 variants={fadeUp} className="mb-5 leading-tight tracking-wide md:mb-7">
            <span className="bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 bg-clip-text text-3xl font-bold text-transparent sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl">
              The SkyView Rooftop
            </span>
            <span className="mt-2 block text-xl font-light text-white sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl">
              Multicuisine Restaurant
            </span>
          </motion.h1>

          <motion.div
            variants={fadeUp}
            className="mx-auto mb-8 max-w-3xl text-base leading-relaxed font-light text-white/90 sm:text-lg md:mb-10 lg:text-xl"
          >
            <div className="mb-3">
              Experience{" "}
              <FlipWords
                className="inline-block min-w-[190px] font-semibold text-amber-400 sm:min-w-[250px]"
                words={restaurantWords}
              />{" "}
              at new heights
            </div>
            <p className="text-sm text-white/80 sm:text-base md:text-lg">
              with breathtaking panoramic views of the city skyline.
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <MotionLink
              href="#book"
              className="inline-block rounded-full border-2 border-amber-400/20 bg-gradient-to-r from-amber-500 to-yellow-600 px-7 py-3.5 text-base font-semibold text-white shadow-2xl shadow-amber-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 sm:px-9 sm:py-4 sm:text-lg"
            >
              Reserve Your Table
            </MotionLink>
          </motion.div>
        </div>
      </motion.div>

      <MotionButton
        type="button"
        onClick={() => setIsMuted((muted) => !muted)}
        aria-label={isMuted ? "Unmute video" : "Mute video"}
        className="absolute bottom-6 right-5 z-50 rounded-full border border-white/20 bg-black/50 p-3 text-white shadow-xl backdrop-blur-sm hover:bg-black/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isMuted ? "muted" : "unmuted"}
            initial={{ opacity: 0, scale: 0.6, rotate: -30 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.6, rotate: 30 }}
            transition={eases.quick}
            className="block"
          >
            {isMuted ? (
              <VolumeX className="h-5 w-5" />
            ) : (
              <Volume2 className="h-5 w-5" />
            )}
          </motion.span>
        </AnimatePresence>
      </MotionButton>

      <motion.div
        className="absolute bottom-7 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center text-white/70"
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        custom={0.7}
        transition={springs.gentle}
      >
        <span className="mb-1 text-[11px] font-light tracking-[0.2em] sm:text-xs">
          SCROLL DOWN
        </span>
        <motion.span
          className="block"
          animate={reduceMotion ? undefined : { y: [0, 7, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        >
          <ChevronDown className="h-5 w-5" />
        </motion.span>
      </motion.div>
    </section>
  );
};

export default HeroSection;
