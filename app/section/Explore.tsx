"use client";

import dynamic from "next/dynamic";
import { ArrowUpRight } from "lucide-react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { ButtonLink } from "../components/ui/ButtonLink";
import { SectionHeading } from "../components/ui/SectionHeading";

const RooftopExplorer = dynamic(
  () => import("@/app/components/scene/RooftopExplorer"),
  {
    ssr: false,
    loading: () => (
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B0A08] sm:aspect-[16/10] lg:aspect-auto lg:h-[620px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/img/gallerysection/frame-aisle.jpg"
          alt="The SkyView rooftop"
          className="photo-grade h-full w-full object-cover"
        />
        <p className="absolute inset-0 flex items-center justify-center text-[9px] font-medium uppercase tracking-[0.3em] text-white/80">
          Preparing the rooftop
        </p>
      </div>
    ),
  },
);

export default function ExploreSection() {
  return (
    <section
      id="explore"
      data-scene="4"
      className="relative overflow-hidden bg-canvas section-y"
    >
      <div className="container-x">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            index="04"
            label="The rooftop"
            title={
              <>
                Walk it before
                <br />
                you <em className="signature text-brass-ink">climb it.</em>
              </>
            }
            description="Look around the terrace from your table: the pergola, the tables under it, the sign wall and the skyline past the parapet. Switch between day, sunset, evening and night, and tap the gold markers for the details."
            className="max-w-3xl"
          />
          <GsapReveal
            delay={0.1}
            className="hidden shrink-0 text-[9px] font-medium uppercase tracking-[0.3em] text-muted md:block"
          >
            Interactive · WebGL
          </GsapReveal>
        </div>

        <GsapReveal variant="scale" className="mt-12">
          <div className="border border-line/15 p-2 sm:p-3">
            <RooftopExplorer />
          </div>
        </GsapReveal>

        <div className="mt-6 flex flex-col gap-5 border-t border-line/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-xs font-light leading-[1.8] text-muted">
            An illustrative model built in Blender from photographs of the real
            rooftop. The room itself — linen, glassware and all — is better in
            person.
          </p>
          <ButtonLink href="#book">
            Reserve a table
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
