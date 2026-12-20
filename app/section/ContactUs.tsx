"use client";

import { ArrowUpRight } from "lucide-react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { SectionHeading } from "../components/ui/SectionHeading";
import { site } from "@/lib/site";

export default function ContactSection() {
  return (
    <section
      id="contact-us"
      className="relative overflow-hidden bg-canvas section-y"
    >
      <div className="container-x">
        <SectionHeading
          index="09"
          label="Contact"
          title={
            <>
              Find us above{" "}
              <em className="signature text-brass-ink">Ambattur.</em>
            </>
          }
          description="Questions about the menu, a reservation or a celebration? Call us, send an email, or simply come up."
          className="max-w-3xl"
        />

        <div className="mt-14 grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <GsapReveal className="grid grid-cols-[5.5rem_1fr] gap-5 border-t border-line/15 py-8 sm:grid-cols-[7rem_1fr] sm:gap-8">
              <h3 className="text-[9px] font-medium uppercase tracking-[0.28em] text-brass-ink">
                Visit
              </h3>
              <div>
                <address className="text-sm font-light not-italic leading-[1.9] text-ink">
                  {site.address.line1}
                  <br />
                  {site.address.line2}
                  <br />
                  {site.address.line3}
                </address>
                <a
                  href={site.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-underline mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-[9px] font-medium uppercase tracking-[0.24em] text-brass-ink transition-colors hover:text-ink"
                >
                  Get directions
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </GsapReveal>

            <GsapReveal delay={0.06} className="grid grid-cols-[5.5rem_1fr] gap-5 border-t border-line/15 py-8 sm:grid-cols-[7rem_1fr] sm:gap-8">
              <h3 className="text-[9px] font-medium uppercase tracking-[0.28em] text-brass-ink">
                Hours
              </h3>
              <div>
                <p className="text-sm font-light text-muted">{site.hoursLabel}</p>
                <p className="mt-1.5 text-sm text-ink">{site.hours}</p>
              </div>
            </GsapReveal>

            <GsapReveal delay={0.12} className="grid grid-cols-[5.5rem_1fr] gap-5 border-y border-line/15 py-8 sm:grid-cols-[7rem_1fr] sm:gap-8">
              <h3 className="text-[9px] font-medium uppercase tracking-[0.28em] text-brass-ink">
                Reservations
              </h3>
              <div className="min-w-0">
                <a
                  href={site.phoneHref}
                  className="link-underline block w-fit text-sm text-ink transition-colors hover:text-brass-ink"
                >
                  {site.phone}
                </a>
                <a
                  href={site.emailHref}
                  className="link-underline mt-2 block truncate text-sm text-muted transition-colors hover:text-ink"
                >
                  {site.email}
                </a>
              </div>
            </GsapReveal>

            <p className="mt-8 max-w-sm text-xs font-light leading-[1.9] text-muted">
              Private events and banquet enquiries are handled by the same
              team. Mention the occasion and we will take it from there.
            </p>
          </div>

          <GsapReveal className="overflow-hidden border border-line/15 bg-surface p-2">
            <iframe
              src={site.mapEmbed}
              title="The SkyView Rooftop location on Google Maps"
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full min-h-[340px] w-full grayscale-[35%] contrast-[0.95] transition-[filter] duration-700 hover:grayscale-0 sm:min-h-[460px]"
            />
          </GsapReveal>
        </div>
      </div>
    </section>
  );
}
