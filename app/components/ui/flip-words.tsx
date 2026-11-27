"use client";

import React, { useEffect, useSyncExternalStore, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/utils/utils";
import { eases } from "@/lib/motion";

const subscribeNever = () => () => {};
const getClientMounted = () => true;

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
  const mounted = useSyncExternalStore(subscribeNever, getClientMounted, () => false);
  const currentWord = words[index] ?? words[0] ?? "";

  // One interval, cleaned up on unmount and whenever inputs change.
  useEffect(() => {
    if (!mounted || reduceMotion || words.length < 2) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % words.length),
      duration,
    );
    return () => window.clearInterval(timer);
  }, [duration, mounted, reduceMotion, words]);

  const animate = mounted && !reduceMotion;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={currentWord}
        initial={animate ? { opacity: 0, y: 10 } : false}
        animate={{ opacity: 1, y: 0 }}
        exit={animate ? { opacity: 0, y: -10 } : undefined}
        transition={eases.smooth}
        className={cn("relative inline-block px-2 text-left", className)}
      >
        {animate
          ? currentWord.split("").map((letter, letterIndex) => (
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
            ))
          : currentWord}
      </motion.span>
    </AnimatePresence>
  );
};
