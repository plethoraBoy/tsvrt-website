"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Compass, Leaf, Sparkles } from "lucide-react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { GsapParallax } from "../components/motion/GsapParallax";
import { GsapStagger } from "../components/motion/GsapStagger";
import { ButtonLink } from "../components/ui/ButtonLink";
import { Counter } from "../components/ui/Counter";
import { SectionHeading } from "../components/ui/SectionHeading";
import { fadeUp, springs } from "@/lib/motion";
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
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const mainY = useTransform(scrollYProgress, [0, 1], ["-5%", "5%"]);
  const insetY = useTransform(scrollYProgress, [0, 1], ["10%", "-8%"]);

  return (
    <section
      ref={sectionRef}
      id="about-us"
      className="relative overflow-hidden bg-canvas section-y"
    >
      <div
        className="pointer-events-none absolute -right-32 top-16 h-80 w-80 rounded-full bg-brass/[0.06] blur-3xl"
        aria-hidden="true"
      />
      <div className="container-x">
        <div className="grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-16">
          <GsapReveal variant="slide-left" className="relative">
            <div className="relative">
              <div
                data-gsap="media"
                className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-surface2"
              >
                <motion.div
                  className="absolute inset-[-8%]"
                  style={reduceMotion ? undefined : { y: mainY }}
                >
                  <Image
                    src="/assets/img/about/about.jpg"
                    alt="The dining room at The SkyView Rooftop"
                    fill
                    sizes="(max-width: 1024px) 100vw, 46vw"
                    className="object-cover"
                  />
                </motion.div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
                <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white sm:inset-x-7 sm:bottom-7">
                  <p className="display max-w-[14rem] text-2xl leading-tight">
                    The view from the third floor
                  </p>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80">
                    Ambattur
                  </span>
                </div>
              </div>

              <motion.div
                className="absolute -bottom-8 -right-3 aspect-square w-32 overflow-hidden rounded-3xl border-[6px] border-canvas shadow-2xl sm:w-44 lg:-right-8"
                style={reduceMotion ? undefined : { y: insetY }}
              >
                <Image
                  src="/assets/img/gallerysection/rootop5.jpg"
                  alt="Evening ambience on the SkyView rooftop"
                  fill
                  sizes="176px"
                  className="object-cover"
                />
              </motion.div>

              <div className="absolute -left-3 top-8 hidden items-center gap-2 rounded-full border border-line/15 bg-surface/90 px-4 py-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted shadow-lg backdrop-blur-md sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-brass" aria-hidden="true" />
                Rooftop dining
              </div>
            </div>
          </GsapReveal>

          <div>
            <SectionHeading
              index="01"
              label="Our story"
              title={
                <>
                  A table with a view — and a reason to{" "}
                  <em className="signature not-italic text-brass">linger.</em>
                </>
              }
              description="SkyView was built around a simple idea: the best evenings are the ones that take their time. A long dinner, a changing skyline and a kitchen that can move from Chennai to Mexico without missing a beat."
            />

            <GsapReveal delay={0.12} className="mt-6 max-w-xl space-y-4 text-base leading-relaxed text-muted">
              <p>
                Come for the view, stay for the food. Our kitchen cooks across
                five cuisines, our bar keeps the evening moving, and our team
                makes sure the table feels like yours.
              </p>
            </GsapReveal>

            <GsapStagger className="mt-8 grid gap-3 sm:grid-cols-3" stagger={0.08}>
              {notes.map(({ icon: Icon, title, copy }) => (
                <motion.div
                  key={title}
                  variants={fadeUp}
                  whileHover={{ y: -3 }}
                  transition={springs.soft}
                  className="rounded-2xl border border-line/10 bg-surface/70 p-4"
                >
                  <Icon className="h-4 w-4 text-brass" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold text-ink">{title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{copy}</p>
                </motion.div>
              ))}
            </GsapStagger>

            <GsapReveal delay={0.18} className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="#book">Reserve a table</ButtonLink>
              <ButtonLink href="#menu" variant="secondary">
                See the menu
              </ButtonLink>
            </GsapReveal>

            <GsapReveal delay={0.22} className="mt-10 grid grid-cols-3 gap-4 border-t border-line/10 pt-6">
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
        </div>
      </div>
    </section>
  );
}
