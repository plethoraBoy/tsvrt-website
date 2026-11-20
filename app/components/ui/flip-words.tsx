"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "../../../utils/cn";
import { eases } from "@/lib/motion";

export const FlipWords = ({
  words,
  duration = 3000,
  className,
}: {
  words: string[];
  duration?: number;
  className?: string;
}) => {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const currentWord = words[index] ?? words[0] ?? "";

  // One interval, cleaned up on unmount and whenever inputs change.
  useEffect(() => {
    if (reduceMotion || words.length < 2) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % words.length),
      duration,
    );
    return () => window.clearInterval(timer);
  }, [duration, reduceMotion, words]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={currentWord}
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={eases.smooth}
        className={cn("relative inline-block px-2 text-left", className)}
      >
        {reduceMotion
          ? currentWord
          : currentWord.split("").map((letter, letterIndex) => (
              <motion.span
                key={`${currentWord}-${letterIndex}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  ...eases.quick,
                  delay: Math.min(letterIndex * 0.025, 0.3),
                }}
                className="inline-block"
              >
                {letter === " " ? "\u00A0" : letter}
              </motion.span>
            ))}
      </motion.span>
    </AnimatePresence>
  );
};
