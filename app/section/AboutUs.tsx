"use client";

import Image from "next/image";
import { GsapReveal } from "../components/motion/GsapReveal";
import { GsapStagger } from "../components/motion/GsapStagger";
import { ButtonLink } from "../components/ui/ButtonLink";
import { Counter } from "../components/ui/Counter";
import { SectionHeading } from "../components/ui/SectionHeading";
import { stats } from "@/lib/site";

const notes = [
  {
    title: "Skyline views",
    copy: "The city opens up from the third floor.",
  },
  {
    title: "Five cuisines",
    copy: "Continental, Chinese, Italian, Mexican and Indian.",
  },
  {
    title: "Warm service",
    copy: "A team that remembers how you like your evening.",
  },
];

const numerals = ["I", "II", "III"];

export default function AboutUsSection() {
  return (
    <section
      id="about-us"
      data-scene="2"
      className="relative overflow-hidden bg-canvas section-y"
    >
      <div className="container-x">
        <SectionHeading
          index="01"
          label="The story"
          title={
            <>
              Above the city,
              <br />
              the evening <em className="signature text-brass-ink">lingers.</em>
            </>
          }
          description="SkyView was built around a simple idea: the best evenings are the ones that take their time. A long dinner, a changing skyline and a kitchen that can move from Chennai to Mexico without missing a beat."
          className="max-w-3xl"
        />

        <div className="mt-16 grid gap-12 lg:mt-20 lg:grid-cols-12 lg:gap-16">
          <GsapReveal variant="scale" className="lg:col-span-5">
            <figure>
              <div
                data-gsap="media"
                className="relative aspect-[4/5] overflow-hidden bg-surface2"
              >
                <Image
                  src="/assets/img/about/about.jpg"
                  alt="The dining room at The SkyView Rooftop"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="photo-grade object-cover"
                />
              </div>
              <figcaption className="mt-4 flex items-baseline justify-between gap-4 text-[9px] font-medium uppercase tracking-[0.28em] text-muted">
                <span>The dining room</span>
                <span className="tabular-nums">01 / 03</span>
              </figcaption>
            </figure>
          </GsapReveal>

          <div className="lg:col-span-7 lg:pl-4 xl:pl-10">
            <GsapReveal variant="slide-left">
              <p className="display text-[clamp(1.8rem,2.7vw,2.6rem)] leading-[1.24] text-ink">
                Come for the view. Stay because the table feels like{" "}
                <em className="signature text-brass-ink">yours.</em>
              </p>
              <p className="mt-7 max-w-xl text-sm font-light leading-[1.9] text-muted sm:text-base">
                Our kitchen cooks across five cuisines, our bar keeps the
                evening moving, and our team makes sure the table feels like
                yours. The rooftop does the rest.
              </p>
            </GsapReveal>

            <GsapStagger className="mt-12 border-t border-line/15">
              {notes.map(({ title, copy }, index) => (
                <div
                  key={title}
                  className="group grid grid-cols-[2.5rem_1fr] gap-4 border-b border-line/15 py-6 sm:grid-cols-[4rem_1fr]"
                >
                  <span className="signature pt-0.5 text-lg leading-none text-brass-ink">
                    {numerals[index]}
                  </span>
                  <div className="min-w-0 sm:flex sm:items-baseline sm:justify-between sm:gap-10">
                    <h3 className="text-[11px] font-medium uppercase tracking-[0.22em] text-ink">
                      {title}
                    </h3>
                    <p className="mt-2 max-w-xs text-sm font-light leading-relaxed text-muted sm:mt-0 sm:text-right">
                      {copy}
                    </p>
                  </div>
                </div>
              ))}
            </GsapStagger>

            <GsapReveal
              delay={0.1}
              className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4"
            >
              <ButtonLink href="#book">Reserve a table</ButtonLink>
              <a
                href="#menu"
                className="link-underline inline-flex min-h-[44px] items-center text-[10px] font-medium uppercase tracking-[0.24em] text-ink transition-colors duration-500 hover:text-brass-ink"
              >
                See the menu
              </a>
            </GsapReveal>

            <GsapReveal
              delay={0.15}
              className="mt-14 grid grid-cols-3 border-t border-line/15 pt-8"
            >
              {stats.map((stat, index) => (
                <div
                  key={stat.label}
                  className={index === 0 ? "" : "border-l border-line/15 pl-5 sm:pl-8"}
                >
                  <p className="display text-4xl leading-none text-ink sm:text-5xl">
                    <Counter value={stat.value} suffix={stat.suffix} />
                  </p>
                  <p className="mt-3 max-w-[9rem] text-[9px] font-medium uppercase leading-relaxed tracking-[0.24em] text-muted">
                    {stat.label}
                  </p>
                </div>
              ))}
            </GsapReveal>
          </div>
        </div>

        <GsapReveal variant="scale" className="mt-16 lg:mt-24">
          <figure
            data-gsap="media"
            className="relative aspect-[4/3] overflow-hidden bg-surface2 sm:aspect-[21/9]"
          >
            <Image
              src="/assets/restuarant-img/night_view.jpg"
              alt="The SkyView rooftop after dark"
              fill
              sizes="100vw"
              className="photo-grade object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
            <figcaption className="absolute inset-x-6 bottom-6 flex flex-col gap-2 text-white sm:inset-x-10 sm:bottom-8 sm:flex-row sm:items-end sm:justify-between">
              <p className="signature text-2xl leading-tight sm:text-4xl">
                Evenings above Ambattur.
              </p>
              <span className="text-[9px] font-medium uppercase tracking-[0.28em] text-white/70">
                The rooftop after dark
              </span>
            </figcaption>
          </figure>
        </GsapReveal>
      </div>
    </section>
  );
}
