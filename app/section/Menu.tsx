"use client";

import { motion } from "motion/react";
import HoverImage from "../components/HoverImage";
import { Reveal, Stagger } from "../components/motion/Reveal";
import { MotionLink } from "../components/motion/Pressable";
import { cardHover, fadeUp, iconHover } from "@/lib/motion";

const imageList = [
  {
    heading: "Continental",
    subheading: "Explore our exquisite Continental cuisine",
    imgSrc: "/assets/img/menu/BUTTER GARLIC PRAWN SKEWER.png",
  },
  {
    heading: "Chinese",
    subheading: "Indulge in the flavors of authentic Chinese dishes",
    imgSrc: "/assets/img/menu/CHICKEN STROGANOFF.png",
  },
  {
    heading: "Italian",
    subheading: "Savor the taste of Italy with our Italian specialties",
    imgSrc: "/assets/img/menu/SPICY MEXICAN PASTA _1.png",
  },
  {
    heading: "Mexican",
    subheading: "Spice up your palate with our vibrant Mexican menu",
    imgSrc: "/assets/img/menu/MEXICAN CHICKEN SKEWER.png",
  },
  {
    heading: "Indian",
    subheading: "Delight in our diverse and delicious vegetarian options",
    imgSrc: "/assets/img/menu/ROASTED CHICKEN STEAK WITH MUSHROOM ONION SAUCE.png",
  },
];

const MenuSection = () => {
  return (
    <section
      id="menu"
      className="relative overflow-hidden bg-neutral-950 py-16 lg:py-24"
    >
      <div
        className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_10%,rgba(202,142,36,0.16),transparent_45%),radial-gradient(circle_at_85%_80%,rgba(212,167,106,0.12),transparent_40%)]"
        aria-hidden="true"
      />
      <div className="absolute inset-0 z-0 bg-black/40" aria-hidden="true" />

      <div className="absolute top-20 right-5 sm:right-10 z-0" aria-hidden="true">
        <div className="w-12 sm:w-16 h-12 sm:h-16 rounded-full bg-yellow-600/20 backdrop-blur-sm border border-white/10" />
      </div>
      <div className="absolute bottom-32 left-5 sm:left-12 z-0" aria-hidden="true">
        <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-full bg-green-500/20 backdrop-blur-sm border border-white/10" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <Reveal className="text-center mb-8 sm:mb-12" amount={0.3}>
          <span className="inline-block mb-4 px-4 py-2 sm:px-6 sm:py-3 bg-gradient-to-r from-amber-500/20 to-yellow-500/20 backdrop-blur-md border border-amber-400/30 rounded-full text-amber-400 font-medium tracking-wider uppercase text-xs sm:text-sm">
            SKYCLUSIVE
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black leading-tight bg-gradient-to-r from-white via-amber-100 to-yellow-500 bg-clip-text text-transparent">
            OUR MENU
          </h2>
        </Reveal>

        <Stagger
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto"
          stagger={0.1}
        >
          {imageList.map((item) => (
            <motion.div
              key={item.heading}
              variants={fadeUp}
              className="relative bg-white/10 backdrop-blur-lg border border-white/20 rounded-3xl overflow-hidden shadow-xl group"
              whileHover={cardHover}
            >
              <HoverImage
                heading={item.heading}
                subheading={item.subheading}
                imgSrc={item.imgSrc}
                href="#book"
              />
              <div className="absolute bottom-0 left-0 w-full p-4 sm:p-6 bg-gradient-to-t from-black/80 to-transparent">
                <div className="flex justify-end">
                  <MotionLink
                    href="#book"
                    whileHover={{ x: 4 }}
                    className="inline-flex items-center gap-2 rounded-full bg-amber-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-amber-500 sm:text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                  >
                    Reserve a Table
                    <motion.span whileHover={iconHover} aria-hidden="true">→</motion.span>
                  </MotionLink>
                </div>
              </div>
            </motion.div>
          ))}
        </Stagger>
      </div>
    </section>
  );
};

export default MenuSection;
