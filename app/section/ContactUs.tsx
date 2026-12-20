"use client";

import { ArrowUpRight, Clock, MapPin, Phone } from "lucide-react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { SectionHeading } from "../components/ui/SectionHeading";
import { AnimeBackdrop } from "../components/anime/AnimeBackdrop";
import { site } from "@/lib/site";

export default function ContactSection() {
  return (
    <section id="contact-us" className="relative overflow-hidden bg-canvas section-y">
      <AnimeBackdrop variant="clouds" />
      <div className="container-x relative">
        <SectionHeading
          index="09"
          label="Contact"
          title={
            <>
              Find us above{" "}
              <em className="signature not-italic text-brass-ink">Ambattur.</em>
            </>
          }
          description="Questions about the menu, a reservation or a celebration? Call us, send an email, or simply come up."
          className="max-w-3xl"
        />

        <div className="mt-10 grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
          <div>
            <GsapReveal className="border-t border-line/15">
              <div className="flex gap-4 py-6">
                <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-brass/25 bg-brass/10 text-brass-ink">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-ink">Visit us</h3>
                  <address className="mt-2 text-sm not-italic leading-relaxed text-muted">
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
                    className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-brass-ink transition-colors hover:text-brass-deep"
                  >
                    Get directions
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </GsapReveal>

            <GsapReveal delay={0.06} className="border-t border-line/15">
              <div className="flex gap-4 py-6">
                <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-brass/25 bg-brass/10 text-brass-ink">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-ink">Hours</h3>
                  <p className="mt-2 text-sm text-muted">{site.hoursLabel}</p>
                  <p className="mt-1 text-sm font-medium text-ink">{site.hours}</p>
                </div>
              </div>
            </GsapReveal>

            <GsapReveal delay={0.12} className="border-y border-line/15">
              <div className="flex gap-4 py-6">
                <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-brass/25 bg-brass/10 text-brass-ink">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-ink">Talk to us</h3>
                  <a href={site.phoneHref} className="link-underline mt-2 block text-sm text-muted hover:text-ink">
                    {site.phone}
                  </a>
                  <a href={site.emailHref} className="link-underline mt-1 block truncate text-sm text-muted hover:text-ink">
                    {site.email}
                  </a>
                </div>
              </div>
            </GsapReveal>
          </div>

          <GsapReveal className="corner-ticks overflow-hidden border border-line/10 bg-surface">
            <iframe
              src={site.mapEmbed}
              title="The SkyView Rooftop location on Google Maps"
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full min-h-[320px] w-full grayscale-[35%] contrast-[0.95] transition-[filter] duration-500 hover:grayscale-0 sm:min-h-[420px]"
            />
          </GsapReveal>
        </div>
      </div>
    </section>
  );
}
