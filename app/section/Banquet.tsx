"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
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
  },
  {
    title: "Corporate events",
    copy: "Off-sites, launches and team dinners that do not feel like work.",
  },
  {
    title: "Birthdays",
    copy: "Cake, candles and a table full of your favourite people.",
  },
  {
    title: "Private parties",
    copy: "Anniversaries, reunions and everything else worth celebrating.",
  },
];

const amenities = [
  "Panoramic skyline views",
  "Customisable layouts",
  "Multicuisine catering",
  "A dedicated event host",
];

const numerals = ["I", "II", "III", "IV"];

export default function BanquetSection() {
  return (
    <section
      id="banquet"
      className="relative overflow-hidden bg-canvas2 section-y"
    >
      <div className="container-x">
        <SectionHeading
          index="05"
          label="Celebrations"
          title={
            <>
              Your occasion,
              <br />
              under the <em className="signature text-brass-ink">open sky.</em>
            </>
          }
          description="The SkyView banquet floor is a private room with a public view, built for the moments that deserve more than a regular table."
          className="max-w-3xl"
        />

        <div className="mt-14 grid gap-4 lg:grid-cols-12">
          <GsapReveal className="relative min-h-[440px] overflow-hidden bg-surface2 lg:col-span-7 lg:min-h-[620px]">
            <Image
              data-gsap="media"
              src="/assets/img/banquet/Banhall.jpg"
              alt="The SkyView banquet floor set for an event"
              fill
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="photo-grade object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/5" />
            <div className="absolute inset-x-6 bottom-6 text-white sm:inset-x-10 sm:bottom-10">
              <p className="eyebrow text-brass-ink">Private events</p>
              <h3 className="display mt-4 max-w-lg text-4xl leading-[1.02] sm:text-5xl">
                The SkyView banquet floor
              </h3>
              <p className="mt-4 max-w-lg text-sm font-light leading-[1.85] text-white/65">
                From an intimate dinner to a full-floor celebration, with a menu
                built around your occasion and a team that handles the details.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink
                  href="#book"
                  variant="solidLight"
                  onClick={(event) => {
                    event.preventDefault();
                    requestBooking({ occasion: "Banquet event" });
                  }}
                >
                  Plan an event
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink href="#contact-us" variant="light">
                  Ask a question
                </ButtonLink>
              </div>
            </div>
          </GsapReveal>

          <div className="grid gap-4 lg:col-span-5">
            <GsapReveal className="relative overflow-hidden bg-[#0B0A08]">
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

            <GsapStagger
              className="border-t border-line/15 bg-surface"
              stagger={0.08}
            >
              {eventTypes.map(({ title, copy }, index) => (
                <motion.a
                  key={title}
                  href="#book"
                  variants={fadeUp}
                  transition={springs.soft}
                  onClick={(event) => {
                    event.preventDefault();
                    requestBooking({ occasion: title });
                  }}
                  aria-label={`Plan a ${title.toLowerCase()}`}
                  className="group flex items-center gap-5 border-b border-line/15 px-6 py-5 text-left transition-colors duration-500 last:border-b-0 hover:bg-ink/[0.03]"
                >
                  <span className="signature shrink-0 text-base text-brass-ink">
                    {numerals[index]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="display block text-xl leading-tight text-ink">
                      {title}
                    </span>
                    <span className="mt-1 block text-sm font-light leading-relaxed text-muted">
                      {copy}
                    </span>
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-muted transition-all duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brass-ink"
                    aria-hidden="true"
                  />
                </motion.a>
              ))}
            </GsapStagger>
          </div>
        </div>

        <GsapReveal
          className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-t border-line/15 pt-6"
          delay={0.1}
        >
          {amenities.map((label) => (
            <div
              key={label}
              className="flex items-center gap-3 text-[9px] font-medium uppercase tracking-[0.26em] text-muted"
            >
              <span className="h-1 w-1 shrink-0 rotate-45 bg-brass" aria-hidden="true" />
              {label}
            </div>
          ))}
        </GsapReveal>
      </div>
    </section>
  );
}
