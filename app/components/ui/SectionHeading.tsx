import type { ReactNode } from "react";
import { cn } from "@/utils/utils";

type SectionHeadingProps = {
  index: string;
  label: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  className?: string;
  titleClassName?: string;
  descriptionClassName?: string;
};

/**
 * Editorial section masthead: a gold rule and a tracked label, then the
 * display title and a short standfirst. `GsapExperience` animates the rule,
 * the split title words and the standfirst from the data-gsap hooks.
 */
export function SectionHeading({
  label,
  title,
  description,
  align = "left",
  className,
  titleClassName,
  descriptionClassName,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(align === "center" && "mx-auto text-center", className)}
      data-gsap="heading"
    >
      <div
        className={cn(
          "flex items-center gap-5",
          align === "center" && "justify-center",
        )}
      >
        <span
          className="eyebrow shrink-0"
          data-gsap="heading-eyebrow"
        >
          <span className="h-px w-8 bg-brass/60" aria-hidden="true" />
          {label}
        </span>
        <span
          className={cn("h-px flex-1 bg-line/15", align === "center" && "hidden")}
          data-gsap="heading-rule"
          aria-hidden="true"
        />
      </div>

      <h2
        className={cn(
          "display mt-7 text-[clamp(2.6rem,5vw,4.6rem)] leading-[1.02] tracking-[-0.015em] text-ink",
          titleClassName,
        )}
        data-gsap="heading-title"
      >
        {title}
      </h2>

      {description ? (
        <p
          className={cn(
            "mt-6 max-w-xl text-sm font-light leading-[1.9] text-muted sm:text-base",
            align === "center" && "mx-auto",
            descriptionClassName,
          )}
          data-gsap="heading-copy"
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
