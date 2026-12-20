"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useRef, useState, type UIEvent } from "react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { SectionHeading } from "../components/ui/SectionHeading";
import { occasions } from "@/lib/site";
import { requestBooking } from "@/lib/booking";
import { springs } from "@/lib/motion";

export function EventsSection() {
  const railRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const reduceMotion = useReducedMotion();

  const scrollRail = (direction: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({
      left: direction * Math.max(rail.clientWidth * 0.78, 280),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const rail = event.currentTarget;
    const max = rail.scrollWidth - rail.clientWidth;
    setProgress(max > 0 ? rail.scrollLeft / max : 0);
  };

  return (
    <section
      id="events"
      className="relative overflow-hidden bg-canvas section-y"
    >
      <div className="container-x">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            index="06"
            label="Occasions"
            title={
              <>
                For the moments
                <br />
                that <em className="signature text-brass-ink">matter.</em>
              </>
            }
            description="A birthday, a proposal, a team dinner or just a Tuesday that deserves better. Tell us the occasion and we will build the evening around it."
            className="max-w-2xl"
          />

          <GsapReveal delay={0.1} className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => scrollRail(-1)}
              aria-label="Previous occasions"
              className="flex h-11 w-11 items-center justify-center border border-line/20 text-ink transition-colors duration-500 hover:border-ink/60"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail(1)}
              aria-label="Next occasions"
              className="flex h-11 w-11 items-center justify-center border border-line/20 text-ink transition-colors duration-500 hover:border-ink/60"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </GsapReveal>
        </div>
      </div>

      <div
        ref={railRef}
        data-gsap="rail"
        onScroll={handleScroll}
        tabIndex={0}
        role="region"
        aria-label="Occasions carousel"
        className="no-scrollbar mt-12 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 sm:scroll-px-8 sm:px-8 lg:scroll-px-14 lg:px-14"
      >
        {occasions.map((item, index) => (
          <motion.a
            key={item.title}
            href="#book"
            onClick={(event) => {
              event.preventDefault();
              requestBooking({
                occasion: item.category,
                message: `I'd like to plan a ${item.title.toLowerCase()}.`,
              });
            }}
            aria-label={`Plan a ${item.title.toLowerCase()}`}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.995 }}
            transition={springs.soft}
            className="group relative w-[82vw] max-w-[420px] shrink-0 snap-start overflow-hidden bg-surface2 text-left sm:w-[44vw] lg:w-[31%]"
          >
            <div className="relative aspect-[4/5] overflow-hidden">
              <Image
                src={item.image}
                alt={item.alt}
                fill
                sizes="(max-width: 640px) 82vw, (max-width: 1024px) 44vw, 31vw"
                className="photo-grade object-cover transition-transform duration-[1300ms] ease-out group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/10" />

              <div className="absolute inset-x-6 top-6 flex items-center justify-between gap-4 text-[9px] font-medium uppercase tracking-[0.28em] text-white/75">
                <span>{item.category}</span>
                <span className="signature text-base tracking-normal text-white/80">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <div className="absolute inset-x-6 bottom-6 text-white">
                <h3 className="display text-3xl leading-[1.05] sm:text-4xl">
                  {item.title}
                </h3>
                <p className="mt-3 max-w-xs text-sm font-light leading-[1.8] text-white/65">
                  {item.description}
                </p>
                <span className="mt-6 inline-flex items-center gap-2 border-t border-white/20 pt-4 text-[9px] font-medium uppercase tracking-[0.26em] text-brass-ink">
                  Plan this occasion
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </motion.a>
        ))}
      </div>

      <div className="container-x mt-6 flex items-center justify-between gap-4">
        <span className="text-[9px] font-medium uppercase tracking-[0.28em] text-muted">
          Swipe to explore
        </span>
        <div className="h-px w-28 overflow-hidden bg-line/15" aria-hidden="true">
          <motion.div
            className="h-full origin-left bg-brass"
            animate={{ scaleX: Math.max(progress, 0.06) }}
            transition={springs.soft}
          />
        </div>
      </div>
    </section>
  );
}
