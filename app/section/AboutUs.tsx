"use client";

import Image from "next/image";
import { Compass, Leaf, Sparkles } from "lucide-react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { GsapStagger } from "../components/motion/GsapStagger";
import { ButtonLink } from "../components/ui/ButtonLink";
import { Counter } from "../components/ui/Counter";
import { SectionHeading } from "../components/ui/SectionHeading";
import { AnimeBackdrop } from "../components/anime/AnimeBackdrop";
import { HostIllustration } from "../components/anime/HostIllustration";
import { stats } from "@/lib/site";

const notes = [
  {
    icon: Compass,
    title: "Skyline views",
    copy: "The city opens up from the third floor.",
  },
  {
    icon: Leaf,
    title: "Five cuisines",
    copy: "Continental, Chinese, Italian, Mexican and Indian.",
  },
  {
    icon: Sparkles,
    title: "Warm service",
    copy: "A team that remembers how you like your evening.",
  },
];

export default function AboutUsSection() {
  return (
    <section id="about-us" data-scene="2" className="relative overflow-hidden bg-canvas section-y">
      <AnimeBackdrop variant="clouds" />
      <div className="container-x relative">
        <SectionHeading
          index="01"
          label="Our story"
          title={
            <>
              A table with a view, and a reason to{" "}
              <em className="signature not-italic text-brass-ink">linger.</em>
            </>
          }
          description="SkyView was built around a simple idea: the best evenings are the ones that take their time. A long dinner, a changing skyline and a kitchen that can move from Chennai to Mexico without missing a beat."
          className="max-w-3xl"
        />

        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <GsapReveal variant="slide-left">
              <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                Come for the view, stay for the food. Our kitchen cooks across
                five cuisines, our bar keeps the evening moving, and our team
                makes sure the table feels like yours.
              </p>
            </GsapReveal>

            <GsapStagger className="mt-10" stagger={0.08}>
              {notes.map(({ icon: Icon, title, copy }) => (
                <div
                  key={title}
                  className="flex gap-4 border-t border-line/10 py-5"
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brass/25 bg-brass/10 text-brass-ink">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{copy}</p>
                  </div>
                </div>
              ))}
            </GsapStagger>

            <GsapReveal delay={0.14} className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="#book">Reserve a table</ButtonLink>
              <ButtonLink href="#menu" variant="secondary">
                See the menu
              </ButtonLink>
            </GsapReveal>

            <GsapReveal delay={0.18} className="mt-12 grid grid-cols-3 gap-4 border-t border-line/10 pt-7">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <p className="display text-4xl leading-none text-ink sm:text-5xl">
                    <Counter value={stat.value} suffix={stat.suffix} />
                  </p>
                  <p className="mt-2 max-w-[9rem] text-[10px] font-semibold uppercase leading-relaxed tracking-[0.14em] text-muted">
                    {stat.label}
                  </p>
                </div>
              ))}
            </GsapReveal>
          </div>

          <GsapReveal variant="scale" className="lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-12">
              <div
                data-gsap="media"
                className="relative aspect-[4/3] overflow-hidden bg-surface2 sm:col-span-12 sm:aspect-[16/10]"
              >
                <Image
                  src="/assets/img/about/about.jpg"
                  alt="The dining room at The SkyView Rooftop"
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="photo-grade object-cover"
                />
              </div>
              <div
                data-gsap="media"
                className="relative aspect-[16/10] overflow-hidden bg-surface2 sm:col-span-7"
              >
                <Image
                  src="/assets/img/gallerysection/frame-tabletop.jpg"
                  alt="A set table with water glasses at SkyView"
                  fill
                  sizes="(max-width: 640px) 100vw, 34vw"
                  className="photo-grade object-cover"
                />
              </div>
              <div
                data-gsap="media"
                className="relative aspect-[16/10] overflow-hidden bg-surface2 sm:col-span-5"
              >
                <Image
                  src="/assets/img/gallerysection/rootop5.jpg"
                  alt="Staff setting rooftop tables during the day"
                  fill
                  sizes="(max-width: 640px) 100vw, 24vw"
                  className="photo-grade object-cover"
                />
              </div>
            </div>
          </GsapReveal>
        </div>

        <GsapReveal variant="scale" className="mt-10">
          <figure
            data-gsap="media"
            className="relative aspect-[4/3] overflow-hidden bg-midnight sm:aspect-[21/9]"
          >
            <HostIllustration className="absolute inset-0 h-full w-full" />
            <figcaption className="absolute bottom-4 left-4 max-w-xs bg-midnight/75 px-3 py-2 text-[11px] leading-relaxed text-white/85 backdrop-blur-sm">
              Illustration: a golden-hour welcome above Ambattur. Artwork,
              not a photograph of staff or the room.
            </figcaption>
          </figure>
        </GsapReveal>
      </div>
    </section>
  );
}
