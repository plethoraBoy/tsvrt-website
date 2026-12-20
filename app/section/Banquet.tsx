"use client";

import Image from "next/image";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Baby,
  Briefcase,
  CakeSlice,
  LayoutGrid,
  Mountain,
  PartyPopper,
  UserRound,
  UtensilsCrossed,
} from "lucide-react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { GsapStagger } from "../components/motion/GsapStagger";
import { ButtonLink } from "../components/ui/ButtonLink";
import { SectionHeading } from "../components/ui/SectionHeading";
import { AnimeBackdrop } from "../components/anime/AnimeBackdrop";
import { requestBooking } from "@/lib/booking";
import { fadeUp, springs } from "@/lib/motion";

const eventTypes = [
  {
    title: "Baby showers",
    copy: "A gentle, joyful afternoon with the skyline as your backdrop.",
    icon: Baby,
  },
  {
    title: "Corporate events",
    copy: "Off-sites, launches and team dinners that do not feel like work.",
    icon: Briefcase,
  },
  {
    title: "Birthdays",
    copy: "Cake, candles and a table full of your favourite people.",
    icon: CakeSlice,
  },
  {
    title: "Private parties",
    copy: "Anniversaries, reunions and everything else worth celebrating.",
    icon: PartyPopper,
  },
];

const amenities = [
  { icon: Mountain, label: "Panoramic skyline views" },
  { icon: LayoutGrid, label: "Customisable layouts" },
  { icon: UtensilsCrossed, label: "Multicuisine catering" },
  { icon: UserRound, label: "A dedicated event host" },
];

export default function BanquetSection() {
  return (
    <section id="banquet" className="relative overflow-hidden bg-canvas2 section-y">
      <AnimeBackdrop variant="clouds" />
      <div className="container-x relative">
        <SectionHeading
          index="05"
          label="Celebrations"
          title={
            <>
              Your occasion, under the{" "}
              <em className="signature not-italic text-brass-ink">open sky.</em>
            </>
          }
          description="The SkyView banquet floor is a private room with a public view, built for the moments that deserve more than a regular table."
          className="max-w-3xl"
        />

        <div className="mt-10 grid gap-4 lg:grid-cols-12">
          <GsapReveal className="corner-ticks relative min-h-[420px] overflow-hidden bg-surface2 [--tick-color:rgb(255_255_255/0.45)] lg:col-span-7 lg:min-h-[600px]">
            <Image
              data-gsap="media"
              src="/assets/img/banquet/Banhall.jpg"
              alt="The SkyView banquet floor set for an event"
              fill
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="photo-grade object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/5" />
            <div className="absolute inset-x-6 bottom-6 text-white sm:inset-x-8 sm:bottom-8">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sunset">
                Private events
              </span>
              <h3 className="display mt-3 max-w-lg text-4xl leading-[0.98] sm:text-5xl">
                The SkyView banquet floor
              </h3>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/75">
                From an intimate dinner to a full-floor celebration, with a menu
                built around your occasion and a team that handles the details.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink
                  href="#book"
                  variant="solidLight"
                  onClick={(event) => {
                    event.preventDefault();
                    requestBooking({ occasion: "Banquet event" });
                  }}
                >
                  Plan an event
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink href="#contact-us" variant="light">
                  Ask a question
                </ButtonLink>
              </div>
            </div>
          </GsapReveal>

          <div className="grid gap-4 lg:col-span-5">
            <GsapReveal className="relative overflow-hidden bg-midnight">
              <div className="relative aspect-[16/8]">
                <Image
                  src="/assets/img/banquet/bqbg.jpg"
                  alt="The illuminated SkyView Banquet sign"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="photo-grade object-cover object-[center_22%]"
                />
              </div>
            </GsapReveal>

            <GsapStagger className="border border-line/10 bg-surface" stagger={0.08}>
              {eventTypes.map(({ title, copy, icon: Icon }) => (
                <motion.a
                  key={title}
                  href="#book"
                  variants={fadeUp}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  transition={springs.soft}
                  onClick={(event) => {
                    event.preventDefault();
                    requestBooking({ occasion: title });
                  }}
                  aria-label={`Plan a ${title.toLowerCase()}`}
                  className="group flex items-center gap-4 border-b border-line/10 px-5 py-4 text-left transition-colors last:border-b-0 hover:bg-ink/[0.03]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brass/25 bg-brass/10 text-brass-ink">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold text-ink">{title}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-muted">{copy}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-brass-ink">
                    Plan this
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </motion.a>
              ))}
            </GsapStagger>
          </div>
        </div>

        <GsapReveal
          className="mt-4 grid gap-px border border-line/10 bg-line/10 sm:grid-cols-2 lg:grid-cols-4"
          delay={0.1}
        >
          {amenities.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-3 bg-surface px-5 py-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brass/10 text-brass-ink">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-medium text-ink">{label}</span>
            </div>
          ))}
        </GsapReveal>
      </div>
    </section>
  );
}
