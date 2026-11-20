/* eslint-disable react/no-unescaped-entities */
"use client";

import React from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { Reveal, Stagger } from "../components/motion/Reveal";
import { MotionLink } from "../components/motion/Pressable";
import { cardHover, fadeUp } from "@/lib/motion";

const photos = [
  { alt: "Restaurant Interior", className: "aspect-[4/5]" },
  { alt: "Fine Dining", className: "aspect-square" },
  { alt: "Rooftop View", className: "aspect-square" },
  { alt: "Restaurant Ambiance", className: "aspect-[4/3]" },
];

const AboutUsSection = () => {
  return (
    <section
      id="about-us"
      className="relative min-h-screen bg-gradient-to-br from-black via-gray-900 to-black overflow-hidden"
    >
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute top-20 left-10 w-72 h-72 bg-gradient-to-r from-amber-500/10 to-yellow-500/10 rounded-full blur-3xl" />
        <div className="absolute top-60 right-20 w-96 h-96 bg-gradient-to-l from-orange-500/5 to-red-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-1/3 w-80 h-80 bg-gradient-to-r from-purple-500/8 to-pink-500/8 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 container mx-auto px-6 md:px-8 lg:px-12 py-20 md:py-32 max-w-7xl">
        <Reveal className="text-center mb-16 md:mb-20 lg:mb-24" amount={0.3}>
          <div className="inline-block mb-4 md:mb-6">
            <span className="px-5 py-2 md:px-6 md:py-3 bg-gradient-to-r from-amber-500/20 to-yellow-500/20 backdrop-blur-md border border-amber-400/30 rounded-full text-amber-400 font-medium tracking-wider uppercase text-xs md:text-sm">
              About SkyView
            </span>
          </div>

          <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black mb-4 md:mb-6 leading-tight">
            <span className="bg-gradient-to-r from-white via-amber-100 to-amber-300 bg-clip-text text-transparent">
              Elevated
            </span>
            <br />
            <span className="bg-gradient-to-r from-amber-400 via-yellow-500 to-orange-500 bg-clip-text text-transparent">
              Dining
            </span>
          </h2>

          <p className="text-md md:text-lg text-gray-300 max-w-2xl mx-auto leading-relaxed font-light">
            Where fine food meets breathtaking views.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <Reveal variant="slideFromLeft" className="w-full flex justify-center lg:justify-start" amount={0.15}>
            <Stagger className="grid grid-cols-2 gap-4 md:gap-6" stagger={0.1}>
              <div className="space-y-4">
                {photos.slice(0, 2).map((photo, index) => (
                  <motion.div
                    key={photo.alt}
                    variants={fadeUp}
                    custom={index * 0.1}
                    className={`${photo.className} rounded-3xl overflow-hidden shadow-2xl`}
                    whileHover={cardHover}
                  >
                    <Image
                      src="/assets/img/about/about.jpg"
                      alt={photo.alt}
                      width={400}
                      height={500}
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                ))}
              </div>
              <div className="pt-6 md:pt-8">
                {photos.slice(2).map((photo, index) => (
                  <motion.div
                    key={photo.alt}
                    variants={fadeUp}
                    custom={index * 0.1}
                    className={`${photo.className} rounded-3xl overflow-hidden shadow-2xl ${
                      index === 0 ? "mb-4" : ""
                    }`}
                    whileHover={cardHover}
                  >
                    <Image
                      src="/assets/img/about/about.jpg"
                      alt={photo.alt}
                      width={400}
                      height={400}
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                ))}
              </div>
            </Stagger>
          </Reveal>

          <Reveal
            variant="slideFromRight"
            className="text-center lg:text-left mt-8 lg:mt-0"
            delay={0.1}
          >
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 md:mb-6 leading-tight">
              <span className="text-white">Experience the</span>
              <br />
              <span className="bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
                Extraordinary
              </span>
            </h2>

            <p className="text-gray-300 text-md md:text-lg leading-relaxed mb-6">
              SkyView combines exquisite cuisine with stunning rooftop scenery —
              making every moment unforgettable.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <MotionLink
                href="#book"
                className="px-8 py-3 md:px-10 md:py-4 bg-gradient-to-r from-amber-500 to-yellow-600 text-white font-semibold rounded-full shadow-lg shadow-amber-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Reserve
              </MotionLink>
              <MotionLink
                href="#menu"
                className="px-8 py-3 md:px-10 md:py-4 border-2 border-amber-400/50 text-amber-400 font-semibold rounded-full hover:bg-amber-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Menu
              </MotionLink>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default AboutUsSection;
