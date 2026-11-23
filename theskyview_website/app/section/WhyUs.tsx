"use client";

import Image from "next/image";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  HeartHandshake,
  Music2,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { Reveal } from "../components/motion/Reveal";
import { SectionHeading } from "../components/ui/SectionHeading";
import { requestBooking } from "@/lib/booking";
import { springs } from "@/lib/motion";

const equalizer = [0, 1, 2, 3, 4];

export default function WhyUsSection() {
  return (
    <section id="why-us" className="relative overflow-hidden bg-canvas section-y">
      <div
        className="pointer-events-none absolute -left-40 top-1/3 h-96 w-96 rounded-full bg-brass/[0.05] blur-3xl"
        aria-hidden="true"
      />
      <div className="container-x">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            index="03"
            label="The experience"
            title={
              <>
                More than a meal.{" "}
                <em className="signature not-italic text-brass">A whole evening.</em>
              </>
            }
            description="The food is the reason you come. The rooftop, the music and the people are the reason you stay."
            className="max-w-2xl"
          />
          <Reveal delay={0.1} className="hidden shrink-0 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted md:flex">
            <Sparkles className="h-3.5 w-3.5 text-brass" aria-hidden="true" />
            Rooftop · Live music · Private dining
          </Reveal>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[210px]">
          <Reveal
            className="relative min-h-[360px] overflow-hidden rounded-[2rem] bg-surface2 md:col-span-2 md:row-span-2 lg:min-h-0"
            amount={0.15}
          >
            <Image
              src="/assets/img/gallerysection/rootop5.jpg"
              alt="Evening on the SkyView rooftop"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover transition-transform duration-[1.2s] ease-out hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10" />
            <div className="absolute inset-x-6 bottom-6 text-white sm:inset-x-8 sm:bottom-8">
              <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e8cb8c]">
                The view
              </span>
              <h3 className="display mt-3 max-w-md text-4xl leading-[0.98] sm:text-5xl">
                The city turns gold, then dark. The rooftop does the rest.
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">
                Every table faces the skyline. Come for golden hour, stay for
                the lights.
              </p>
              <a
                href="#gallery"
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:text-[#e8cb8c]"
              >
                See the gallery
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </Reveal>

          <Reveal
            className="rounded-[2rem] border border-line/10 bg-surface p-6 md:col-span-1 lg:row-span-1"
            amount={0.15}
          >
            <div className="flex items-start justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-brass/20 bg-brass/10 text-brass">
                <Music2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="flex h-8 items-end gap-1" aria-hidden="true">
                {equalizer.map((bar) => (
                  <motion.span
                    key={bar}
                    className="w-1 origin-bottom rounded-full bg-brass/70"
                    style={{ height: `${8 + bar * 4}px` }}
                    animate={{ scaleY: [0.35, 1, 0.5, 0.85, 0.35] }}
                    transition={{
                      duration: 1.4,
                      repeat: Infinity,
                      delay: bar * 0.12,
                      ease: "easeInOut",
                    }}
                  />
                ))}
              </div>
            </div>
            <h3 className="mt-5 text-lg font-semibold text-ink">Live music</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Some evenings deserve a soundtrack. Ours arrives after sunset.
            </p>
          </Reveal>

          <Reveal
            className="rounded-[2rem] border border-line/10 bg-surface p-6 md:col-span-1 lg:row-span-1"
            amount={0.15}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-brass/20 bg-brass/10 text-brass">
              <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-5 text-lg font-semibold text-ink">Five cuisines</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Continental, Chinese, Italian, Mexican and Indian — one kitchen,
              no compromises.
            </p>
          </Reveal>

          <motion.a
            href="#book"
            onClick={(event) => {
              event.preventDefault();
              requestBooking({ occasion: "Private celebration" });
            }}
            aria-label="Plan a private celebration"
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.99 }}
            transition={springs.soft}
            className="group relative min-h-[210px] overflow-hidden rounded-[2rem] border border-line/10 bg-surface2 text-left"
          >
            <Image
              src="/assets/img/banquet/Banhall.jpg"
              alt="The SkyView banquet floor"
              fill
              sizes="(max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            <div className="absolute inset-x-5 bottom-5 text-white">
              <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#e8cb8c]">
                Celebrations
              </span>
              <h3 className="display mt-2 text-2xl leading-tight">
                Private celebrations
              </h3>
              <span className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/75">
                Plan an event
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </div>
          </motion.a>

          <Reveal
            className="rounded-[2rem] border border-line/10 bg-surface p-6 md:col-span-1 lg:row-span-1"
            amount={0.15}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-brass/20 bg-brass/10 text-brass">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-5 text-lg font-semibold text-ink">Warm service</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              A team that remembers how you like your evening — and makes sure
              the table feels like yours.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
