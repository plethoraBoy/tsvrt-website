"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/utils/utils";

type Variant = "primary" | "secondary" | "light" | "solidLight";

const variants: Record<Variant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  light: "btn-light",
  solidLight: "btn-solid-light",
};

type ButtonLinkProps = ComponentProps<"a"> & {
  variant?: Variant;
  children: ReactNode;
};

/**
 * Plain anchors keep native navigation semantics. The shared GSAP controller
 * adds the magnetic pull and press feedback, so Motion and GSAP never fight
 * over the same transform.
 */
export function ButtonLink({
  variant = "primary",
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <a className={cn(variants[variant], className)} {...props}>
      {children}
    </a>
  );
}

type ButtonProps = ComponentProps<"button"> & {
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
    <button className={cn(variants[variant], className)} {...props}>
      {children}
    </button>
  );
}
