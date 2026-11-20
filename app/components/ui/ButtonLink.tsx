"use client";

import { motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";
import { springs } from "@/lib/motion";
import { cn } from "@/utils/utils";

type Variant = "primary" | "secondary" | "light" | "solidLight";

const variants: Record<Variant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  light: "btn-light",
  solidLight: "btn-solid-light",
};

type ButtonLinkProps = ComponentProps<typeof motion.a> & {
  variant?: Variant;
  children: ReactNode;
};

export function ButtonLink({
  variant = "primary",
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <motion.a
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={springs.snappy}
      className={cn(variants[variant], className)}
      {...props}
    >
      {children}
    </motion.a>
  );
}

type ButtonProps = ComponentProps<typeof motion.button> & {
  variant?: Variant;
  children: ReactNode;
};

export function Button({
  variant = "primary",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={springs.snappy}
      className={cn(variants[variant], className)}
      {...props}
    >
      {children}
    </motion.button>
  );
}
