import type { ReactNode } from "react";
import { chapterByIndex } from "@/lib/chapters";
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

/* The evening runs 18:30 to 02:00; each chapter is pinned to a time so the
   page reads as one continuous night rather than a stack of sections. */

/**
 * Chapter plate: a hairline register with index, time and label, then the
 * display title. `GsapExperience` animates the register rule, split title
 * words and description from the data-gsap hooks.
 */
export function SectionHeading({
  index,
  label,
  title,
  description,
  align = "left",
  className,
  titleClassName,
  descriptionClassName,
}: SectionHeadingProps) {
  const time = chapterByIndex.get(index)?.time;

  return (
    <div
      className={cn(align === "center" && "mx-auto text-center", className)}
      data-gsap="heading"
    >
      <div
        className={cn(
          "flex items-center gap-4 sm:gap-5",
          align === "center" && "justify-center",
        )}
      >
        <span
          className="text-[10px] font-semibold uppercase tracking-[0.24em] text-brass-ink tabular-nums"
          data-gsap="heading-eyebrow"
        >
          Ch. {index}
        </span>
        <span
          className="h-px flex-1 bg-line/20"
          data-gsap="heading-rule"
          aria-hidden="true"
        />
        {time ? (
          <span className="hidden text-[10px] font-medium uppercase tracking-[0.22em] text-muted tabular-nums sm:block">
            {time} · Chennai
          </span>
        ) : null}
        <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-muted">
          {label}
        </span>
      </div>

      <h2
        className={cn(
          "display mt-6 text-[clamp(2.4rem,4.8vw,4.4rem)] leading-[0.94] tracking-[-0.02em] text-ink",
          titleClassName,
        )}
        data-gsap="heading-title"
      >
        {title}
      </h2>

      {description ? (
        <p
          className={cn(
            "mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg",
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
