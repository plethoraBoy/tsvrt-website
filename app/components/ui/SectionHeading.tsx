import type { ReactNode } from "react";
import { Reveal } from "../motion/Reveal";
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
  return (
    <Reveal
      className={cn(
        "max-w-3xl",
        align === "center" && "mx-auto text-center",
        className,
      )}
      amount={0.25}
    >
      <p
        className={cn(
          "eyebrow",
          align === "center" && "justify-center",
        )}
      >
        <span className="text-brass">{index}</span>
        <span className="eyebrow-line" aria-hidden="true" />
        <span>{label}</span>
      </p>
      <h2
        className={cn(
          "display mt-5 text-[2.65rem] leading-[0.98] text-ink sm:text-5xl lg:text-6xl",
          titleClassName,
        )}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg",
            align === "center" && "mx-auto",
            descriptionClassName,
          )}
        >
          {description}
        </p>
      ) : null}
    </Reveal>
  );
}
