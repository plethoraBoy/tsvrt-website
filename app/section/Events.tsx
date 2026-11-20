"use client";

import React from "react";
import Image from "next/image";
import { Card, Carousel } from "../components/ui/apple-cara";
import { Reveal } from "../components/motion/Reveal";

const DummyContent = ({ type }: { type: string }) => (
  <div className="rounded-3xl bg-neutral-100 p-6 dark:bg-neutral-800 md:p-12">
    <p className="mx-auto max-w-3xl text-base font-sans text-neutral-600 dark:text-neutral-300 md:text-xl">
      <span className="font-bold text-neutral-800 dark:text-white">
        Celebrate with our exclusive {type} packages!
      </span>{" "}
      From themed decorations to delicious catering and fun entertainment, we
      ensure every moment is unforgettable. Whether it&apos;s an intimate dinner
      or a grand celebration, we tailor it your way.
    </p>
    <Image
      src="/assets/img/events/bd.jpg"
      alt={`${type} celebration`}
      height={500}
      width={500}
      sizes="(max-width: 768px) 100vw, 50vw"
      className="mx-auto h-auto w-full rounded-2xl object-cover md:h-1/2 md:w-1/2"
    />
  </div>
);

const data = [
  {
    category: "Events",
    title: "Celebrate Your Birthday in Style",
    src: "/assets/img/events/bd.jpg",
    content: <DummyContent type="Birthday Party" />,
  },
  {
    category: "Private Event",
    title: "Private Dinners",
    src: "/assets/img/events/pe.jpg",
    content: <DummyContent type="Private Party" />,
  },
  {
    category: "Custom",
    title: "Design Your Dream Event",
    src: "/assets/img/events/de.jpg",
    content: <DummyContent type="Custom Party" />,
  },
  {
    category: "Family Gathering",
    title: "Make Memories With Loved Ones",
    src: "/assets/img/events/fg.jpg",
    content: <DummyContent type="Family Gathering" />,
  },
  {
    category: "Romantic Dinner",
    title: "Plan a Romantic Evening",
    src: "/assets/img/events/rd.jpg",
    content: <DummyContent type="Romantic Dinner" />,
  },
];

export function EventsSection() {
  const cards = data.map((card, index) => (
    <Card key={card.src} card={card} index={index} />
  ));

  return (
    <section id="events" className="relative w-full overflow-hidden py-20 md:py-28">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_15%,rgba(202,142,36,0.14),transparent_45%),radial-gradient(circle_at_90%_80%,rgba(212,167,106,0.1),transparent_45%)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-0 bg-black/30" aria-hidden="true" />

      <div className="relative">
        <Reveal className="container mx-auto max-w-7xl px-6" amount={0.3}>
          <span className="mb-4 inline-block rounded-full border border-amber-400/30 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.2em] text-amber-400">
            Events
          </span>
          <h2 className="max-w-3xl text-2xl font-black leading-tight text-white sm:text-3xl md:text-5xl">
            Celebrate Your{" "}
            <span className="bg-gradient-to-r from-amber-400 to-yellow-600 bg-clip-text text-transparent">
              Special Moments
            </span>
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 md:text-base">
            Private dining, family gatherings and celebrations — thoughtfully
            crafted around you.
          </p>
        </Reveal>

        <Carousel items={cards} />
      </div>
    </section>
  );
}
