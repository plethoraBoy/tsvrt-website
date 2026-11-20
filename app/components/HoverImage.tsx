"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import Image from "next/image";
import React, { useRef } from "react";
import { FiArrowRight } from "react-icons/fi";
import { springs } from "@/lib/motion";

interface LinkProps {
  heading: string;
  imgSrc: string;
  subheading: string;
  href: string;
}

const HoverImage = ({ heading, imgSrc, subheading, href }: LinkProps) => {
  const ref = useRef<HTMLAnchorElement | null>(null);
  const reduceMotion = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseXSpring = useSpring(x, springs.soft);
  const mouseYSpring = useSpring(y, springs.soft);

  const top = useTransform(mouseYSpring, [0.5, -0.5], ["40%", "60%"]);
  const left = useTransform(mouseXSpring, [0.5, -0.5], ["60%", "70%"]);

  const handleMouseMove = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (reduceMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((event.clientX - rect.left) / rect.width - 0.5);
    y.set((event.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.a
      ref={ref}
      href={href}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial="initial"
      whileHover="whileHover"
      whileFocus="whileHover"
      className="group relative flex items-center justify-between border-b-2 border-neutral-700 py-4 transition-colors duration-300 hover:border-amber-400 focus-visible:border-amber-400 focus-visible:outline-none md:py-8"
    >
      <div>
        <motion.span
          variants={{ initial: { x: 0 }, whileHover: { x: -8 } }}
          transition={springs.soft}
          className="relative z-10 block text-3xl font-bold text-neutral-500 transition-colors duration-300 group-hover:text-neutral-50 group-focus:text-neutral-50 sm:text-4xl md:text-5xl"
        >
          {heading.split("").map((letter, index) => (
            <motion.span
              key={`${letter}-${index}`}
              variants={{ initial: { x: 0 }, whileHover: { x: 12 } }}
              transition={springs.soft}
              className="inline-block"
            >
              {letter}
            </motion.span>
          ))}
        </motion.span>
        <span className="relative z-10 mt-2 block text-base md:text-lg text-neutral-500 transition-colors duration-300 group-hover:text-neutral-50 group-focus:text-neutral-50">
          {subheading}
        </span>
      </div>

      <motion.div
        aria-hidden="true"
        style={
          reduceMotion
            ? { top: "50%", left: "65%", translateX: "-50%", translateY: "-50%" }
            : { top, left, translateX: "-50%", translateY: "-50%" }
        }
        variants={{
          initial: { scale: 0, rotate: "-12.5deg", opacity: 0 },
          whileHover: { scale: 1, rotate: "8deg", opacity: 1 },
        }}
        transition={springs.soft}
        className="pointer-events-none absolute z-0 h-24 w-32 overflow-hidden rounded-3xl shadow-xl md:h-48 md:w-64"
      >
        <Image
          src={imgSrc}
          alt=""
          width={256}
          height={192}
          sizes="(max-width: 768px) 128px, 256px"
          className="h-full w-full object-cover"
        />
      </motion.div>

      <motion.div
        aria-hidden="true"
        variants={{
          initial: { x: "25%", opacity: 0 },
          whileHover: { x: "0%", opacity: 1 },
        }}
        transition={springs.soft}
        className="relative z-10 p-3 md:p-4"
      >
        <FiArrowRight className="h-8 w-8 text-neutral-50 md:h-10 md:w-10" />
      </motion.div>
    </motion.a>
  );
};

export default HoverImage;
