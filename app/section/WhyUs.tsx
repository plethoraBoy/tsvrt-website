"use client";

import Image from "next/image";
import { ArrowUpRight, HeartHandshake, Music2, UtensilsCrossed } from "lucide-react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { SectionHeading } from "../components/ui/SectionHeading";
import { requestBooking } from "@/lib/booking";
import { cn } from "@/utils/utils";

const columns = [
  {
    icon: Music2,
    title: "Live music",
    copy: "Some evenings deserve a soundtrack. Ours arrives after sunset.",
  },
  {
    icon: UtensilsCrossed,
    title: "Five cuisines",
    copy: "Continental, Chinese, Italian, Mexican and Indian. One kitchen, no compromises.",
  },
  {
    icon: HeartHandshake,
    title: "Warm service",
    copy: "A team that remembers how you like your evening, and makes the table feel like yours.",
  },
];

const numerals = ["I", "II", "III"];

export default function WhyUsSection() {
  return (
    <section
      id="why-us"
      data-scene="3"
      className="relative overflow-hidden bg-canvas section-y"
    >
      <div className="container-x">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            index="03"
            label="The experience"
            title={
              <>
                More than dinner.
                <br />
                An <em className="signature text-brass-ink">evening.</em>
              </>
            }
            description="The food is the reason you come. The rooftop, the music and the people are the reason you stay."
            className="max-w-2xl"
          />
          <GsapReveal
            delay={0.1}
            className="hidden shrink-0 text-[9px] font-medium uppercase tracking-[0.3em] text-muted md:block"
          >
            Rooftop · Live music · Private dining
          </GsapReveal>
        </div>

        <GsapReveal variant="scale" className="mt-14">
          <div className="group relative overflow-hidden bg-surface2">
            <div
              data-gsap="media"
              className="relative aspect-[16/10] sm:aspect-[21/9]"
            >
              <Image
                src="/assets/img/gallerysection/frame-aisle.jpg"
                alt="Rooftop tables at SkyView from floor level"
                fill
                sizes="100vw"
                className="photo-grade object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.02]"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            <div className="absolute inset-x-6 bottom-6 flex flex-col gap-6 text-white sm:inset-x-10 sm:bottom-10 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow text-brass-ink">The view · Golden hour</p>
                <h3 className="display mt-4 max-w-2xl text-3xl leading-[1.02] sm:text-5xl">
                  The city turns gold, then dark. The rooftop does the rest.
                </h3>
                <p className="mt-3 max-w-md text-sm font-light leading-relaxed text-white/65">
                  Every table faces the skyline. Come for golden hour, stay for
                  the lights.
                </p>
              </div>
              <a
                href="#gallery"
                className="link-underline inline-flex min-h-[44px] shrink-0 items-center gap-2 text-[10px] font-medium uppercase tracking-[0.24em] text-white transition-colors hover:text-brass-ink"
              >
                See the gallery
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </GsapReveal>

        <div className="mt-14 grid border-t border-line/15 md:grid-cols-3">
          {columns.map(({ icon: Icon, title, copy }, index) => (
            <GsapReveal
              key={title}
              delay={index * 0.06}
              className={cn(
                "group py-9 md:py-12",
                index !== 0 &&
                  "border-t border-line/15 md:border-l md:border-t-0 md:pl-10",
                index === 1 && "md:pr-10",
                index === 2 && "md:pr-0",
              )}
            >
              <div className="flex items-center justify-between gap-4">
                <span className="signature text-lg text-brass-ink">
                  {numerals[index]}
                </span>
                <Icon
                  className="h-4 w-4 text-muted transition-colors duration-500 group-hover:text-brass-ink"
                  aria-hidden="true"
                />
              </div>
              <h3 className="display mt-8 text-2xl leading-tight text-ink">
                {title}
              </h3>
              <p className="mt-3 max-w-sm text-sm font-light leading-[1.85] text-muted">
                {copy}
              </p>
            </GsapReveal>
          ))}
        </div>

        <GsapReveal variant="scale" className="mt-16">
          <a
            href="#book"
            onClick={(event) => {
              event.preventDefault();
              requestBooking({ occasion: "Private celebration" });
            }}
            aria-label="Plan a private celebration"
            className="group relative block overflow-hidden bg-surface2"
          >
            <div className="relative aspect-[16/10] sm:aspect-[21/7]">
              <Image
                src="/assets/img/banquet/Banhall.jpg"
                alt="The SkyView banquet floor"
                fill
                sizes="100vw"
                className="photo-grade object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.02]"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            <div className="absolute inset-x-6 bottom-6 flex items-end justify-between gap-6 text-white sm:inset-x-10 sm:bottom-10">
              <div>
                <p className="eyebrow text-brass-ink">Celebrations</p>
                <p className="display mt-4 max-w-xl text-3xl leading-[1.02] sm:text-5xl">
                  The banquet floor, to yourselves.
                </p>
              </div>
              <span className="hidden shrink-0 items-center gap-2 text-[10px] font-medium uppercase tracking-[0.24em] text-white/80 transition-colors group-hover:text-white sm:flex">
                Plan an event
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </div>
          </a>
        </GsapReveal>
      </div>
    </section>
  );
}
