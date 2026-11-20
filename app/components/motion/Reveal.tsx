"use client";

import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { revealVariants, staggerGroup, type RevealVariant } from "@/lib/motion";

const motionTags = {
  div: motion.div,
  section: motion.section,
  article: motion.article,
  ul: motion.ul,
  li: motion.li,
  span: motion.span,
  header: motion.header,
} as const;

type RevealProps = {
  children: ReactNode;
  className?: string;
  id?: string;
  style?: CSSProperties;
  variant?: RevealVariant;
  /** Delay in seconds, applied through the shared variant's `custom` value. */
  delay?: number;
  as?: keyof typeof motionTags;
  once?: boolean;
  amount?: number;
};

/** Scroll-triggered entrance used consistently by every section. */
export function Reveal({
  children,
  className,
  id,
  style,
  variant = "fadeUp",
  delay = 0,
  as = "div",
  once = true,
  amount = 0.2,
}: RevealProps) {
  const Tag = motionTags[as];

  return (
    <Tag
      id={id}
      className={className}
      style={style}
      variants={revealVariants[variant]}
      custom={delay}
      initial="hidden"
      whileInView="visible"
      viewport={{ once, amount }}
    >
      {children}
    </Tag>
  );
}

type StaggerProps = {
  children: ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
  as?: keyof typeof motionTags;
  once?: boolean;
  amount?: number;
};

/** Parent wrapper that staggers its `Reveal`/motion children into view. */
export function Stagger({
  children,
  className,
  stagger = 0.09,
  delay = 0,
  as = "div",
  once = true,
  amount = 0.15,
}: StaggerProps) {
  const Tag = motionTags[as];

  return (
    <Tag
      className={className}
      variants={staggerGroup(stagger, delay)}
      initial="hidden"
      whileInView="visible"
      viewport={{ once, amount }}
    >
      {children}
    </Tag>
  );
}
