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
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#14161d] sm:aspect-[16/10] lg:aspect-auto lg:h-[620px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/img/gallerysection/frame-aisle.jpg"
          alt="The SkyView rooftop"
          className="photo-grade h-full w-full object-cover"
        />
        <p className="absolute inset-0 flex items-center justify-center text-[11px] font-semibold uppercase tracking-[0.22em] text-white/85">
          Preparing the rooftop…
        </p>
      </div>
    ),
  },
);

export default function ExploreSection() {
  return (
    <section id="explore" data-scene="4" className="relative overflow-hidden bg-canvas section-y">
      <div className="container-x">
        <SectionHeading
          index="04"
          label="Explore in 3D"
          title={
            <>
              Walk the rooftop,{" "}
              <em className="signature not-italic text-brass-ink">before you climb.</em>
            </>
          }
          description="Look around the terrace from your table: the pergola, the tables under it, the sign wall and the skyline past the parapet. Switch between day, sunset, evening and night, and tap the gold markers for the details."
          className="max-w-3xl"
        />

        <GsapReveal variant="scale" className="mt-10">
          <RooftopExplorer />
        </GsapReveal>

        <div className="mt-5 flex flex-col gap-4 border-t border-line/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-xs leading-relaxed text-muted">
            An illustrative model built in Blender from photographs of the
            real rooftop. The room itself — linen, glassware and all — is
            better in person.
          </p>
          <ButtonLink href="#book">
            Reserve a table
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
