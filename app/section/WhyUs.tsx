"use client";

import Image from "next/image";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  HeartHandshake,
  Music2,
  UtensilsCrossed,
} from "lucide-react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { SectionHeading } from "../components/ui/SectionHeading";
import { AnimeBackdrop } from "../components/anime/AnimeBackdrop";
import { requestBooking } from "@/lib/booking";
import { springs } from "@/lib/motion";

const columns = [
  {
    icon: Music2,
    title: "Live music",
    copy: "Some evenings deserve a soundtrack. Ours arrives after sunset.",
  },
  {
    icon: UtensilsCrossed,
    title: "Five cuisines",
    copy: "Continental, Chinese, Italian, Mexican and Indian, one kitchen, no compromises.",
  },
  {
    icon: HeartHandshake,
    title: "Warm service",
    copy: "A team that remembers how you like your evening, and makes sure the table feels like yours.",
  },
];

export default function WhyUsSection() {
  return (
    <section id="why-us" data-scene="3" className="relative overflow-hidden bg-canvas section-y">
      <AnimeBackdrop variant="petals" petalCount={7} />
      <div className="container-x relative">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            index="03"
            label="The experience"
            title={
              <>
                More than a meal.{" "}
                <em className="signature not-italic text-brass-ink">A whole evening.</em>
              </>
            }
            description="The food is the reason you come. The rooftop, the music and the people are the reason you stay."
            className="max-w-2xl"
          />
          <GsapReveal delay={0.1} className="hidden shrink-0 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted md:block">
            Rooftop · Live music · Private dining
          </GsapReveal>
        </div>

        <GsapReveal variant="scale" className="mt-10">
          <div className="group relative overflow-hidden bg-surface2">
            <div
              data-gsap="media"
              className="corner-ticks relative aspect-[16/10] sm:aspect-[21/9] [--tick-color:rgb(255_255_255/0.45)]"
            >
              <Image
                src="/assets/img/gallerysection/frame-aisle.jpg"
                alt="Rooftop tables at SkyView from floor level"
                fill
                sizes="100vw"
                className="photo-grade object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.02]"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <div className="absolute inset-x-5 bottom-5 flex flex-col gap-4 text-white sm:inset-x-8 sm:bottom-8 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sunset">
                  The view · 21:00
                </p>
                <h3 className="display mt-3 max-w-2xl text-3xl leading-[1.02] sm:text-5xl">
                  The city turns gold, then dark. The rooftop does the rest.
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">
                  Every table faces the skyline. Come for golden hour, stay for
                  the lights.
                </p>
              </div>
              <a
                href="#gallery"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:text-sunset"
              >
                See the gallery
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </GsapReveal>

        <div className="mt-4 grid gap-px border border-line/10 bg-line/10 md:grid-cols-2 lg:grid-cols-4">
          {columns.map(({ icon: Icon, title, copy }, index) => (
            <GsapReveal
              key={title}
              delay={index * 0.06}
              className="group bg-surface p-6"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brass-ink tabular-nums">
                  0{index + 1}
                </span>
                <Icon
                  className="h-4 w-4 text-muted transition-colors duration-300 group-hover:text-brass-ink"
                  aria-hidden="true"
                />
              </div>
              <h3 className="display mt-7 text-2xl leading-tight text-ink">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{copy}</p>
            </GsapReveal>
          ))}

          <motion.a
            href="#book"
            onClick={(event) => {
              event.preventDefault();
              requestBooking({ occasion: "Private celebration" });
            }}
            aria-label="Plan a private celebration"
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.99 }}
            transition={springs.soft}
            className="group relative min-h-[220px] overflow-hidden bg-surface2 text-left"
          >
            <Image
              src="/assets/img/banquet/Banhall.jpg"
              alt="The SkyView banquet floor"
              fill
              sizes="(max-width: 1024px) 50vw, 25vw"
              className="photo-grade object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            <span className="absolute inset-x-5 bottom-5 block text-white">
              <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-sunset">
                Celebrations
              </span>
              <span className="display mt-2 block text-2xl leading-tight">
                Private celebrations
              </span>
              <span className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/80">
                Plan an event
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </span>
          </motion.a>
        </div>
      </div>
    </section>
  );
}
