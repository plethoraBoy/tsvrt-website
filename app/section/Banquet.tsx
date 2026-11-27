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
      <div className="container-x">
        <SectionHeading
          index="04"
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
          <GsapReveal
            className="relative min-h-[420px] overflow-hidden rounded-[2rem] bg-surface2 lg:col-span-7 lg:min-h-[560px]"
           
          >
            <Image
              data-gsap="media"
              src="/assets/img/banquet/Banhall.jpg"
              alt="The SkyView banquet floor set for an event"
              fill
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/5" />
            <div className="absolute inset-x-6 bottom-6 text-white sm:inset-x-8 sm:bottom-8">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C59135]">
                Private events
              </span>
              <h3 className="display mt-3 max-w-lg text-4xl leading-[0.98] sm:text-5xl">
                The SkyView banquet floor
              </h3>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/70">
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

          <GsapStagger className="grid gap-4 sm:grid-cols-2 lg:col-span-5" stagger={0.08}>
            {eventTypes.map(({ title, copy, icon: Icon }) => (
              <motion.a
                key={title}
                href="#book"
                variants={fadeUp}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.99 }}
                transition={springs.soft}
                onClick={(event) => {
                  event.preventDefault();
                  requestBooking({ occasion: title });
                }}
                aria-label={`Plan a ${title.toLowerCase()}`}
                className="group gsap-hover-lift flex min-h-[180px] flex-col justify-between rounded-[2rem] border border-line/10 bg-surface p-5 text-left transition-colors hover:border-brass/30"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-brass/20 bg-brass/10 text-brass-ink transition-transform duration-300 group-hover:rotate-6">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{copy}</p>
                  <span className="mt-4 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-brass-ink">
                    Plan this
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </motion.a>
            ))}
          </GsapStagger>
        </div>

        <GsapReveal
          className="mt-4 grid gap-3 rounded-[2rem] border border-line/10 bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4"
          delay={0.1}
        >
          {amenities.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-3 px-2 py-3">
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
