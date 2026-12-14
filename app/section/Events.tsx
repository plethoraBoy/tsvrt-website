"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useRef, useState, type UIEvent } from "react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { SectionHeading } from "../components/ui/SectionHeading";
import { AnimeBackdrop } from "../components/anime/AnimeBackdrop";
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
    <section id="events" className="relative overflow-hidden bg-canvas section-y">
      <AnimeBackdrop variant="petals" petalCount={6} />
      <div className="container-x relative">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            index="06"
            label="Occasions"
            title={
              <>
                Made for the moments{" "}
                <em className="signature not-italic text-brass-ink">that matter.</em>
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
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line/15 bg-surface text-ink transition-colors hover:border-line/30 hover:bg-ink/5"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail(1)}
              aria-label="Next occasions"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line/15 bg-surface text-ink transition-colors hover:border-line/30 hover:bg-ink/5"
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
        className="no-scrollbar mt-9 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:px-8 lg:px-10"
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
              whileTap={{ scale: 0.99 }}
              transition={springs.soft}
              className="group relative w-[82vw] max-w-[380px] shrink-0 snap-start overflow-hidden border border-line/10 bg-surface2 text-left sm:w-[44vw] lg:w-[31%]"
            >
              <div className="relative aspect-[4/5] overflow-hidden">
                <Image
                  src={item.image}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 640px) 82vw, (max-width: 1024px) 44vw, 31vw"
                  className="photo-grade object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10" />
                <span className="absolute left-5 top-5 rounded-full border border-white/15 bg-black/65 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/85">
                  {item.category}
                </span>
                <span className="absolute right-5 top-5 text-[10px] font-semibold tracking-[0.16em] text-white/80">
                  0{index + 1}
                </span>
                <div className="absolute inset-x-5 bottom-5 text-white">
                  <h3 className="display text-3xl leading-[1.02]">{item.title}</h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/70">
                    {item.description}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-sunset">
                    Plan this occasion
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </motion.a>
        ))}
      </div>

      <div className="container-x mt-5 flex items-center justify-between gap-4">
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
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
