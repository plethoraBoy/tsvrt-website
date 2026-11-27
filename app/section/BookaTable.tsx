"use client";

import Image from "next/image";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { ButtonLink } from "../components/ui/ButtonLink";
import { site } from "@/lib/site";

export default function BookingSection() {
  return (
    <section
      id="book"
      className="relative overflow-hidden bg-[#0c0b09] py-12 text-white sm:py-16 lg:py-20"
    >
      <Image
        src="/assets/restuarant-img/night_view.jpg"
        alt=""
        fill
        sizes="100vw"
        className="object-cover opacity-45"
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/75 to-black/55" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35" />
      <div className="grain pointer-events-none absolute inset-0 z-[1] opacity-50" aria-hidden="true" />

      <div className="container-x relative z-10 grid gap-8 lg:grid-cols-[1fr_0.95fr] lg:items-center lg:gap-12">
        <GsapReveal variant="slide-left">
          <p className="eyebrow text-[#C59135]">
            <span className="text-[#C59135]/80">07</span>
            <span className="eyebrow-line bg-[#C59135]/50" aria-hidden="true" />
            Reservations
          </p>
          <h2 className="display mt-5 max-w-xl text-[2.8rem] leading-[0.98] text-white sm:text-5xl lg:text-6xl">
            Your table above the city is{" "}
            <em className="signature not-italic text-[#C59135]">waiting.</em>
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
            Call us, send a WhatsApp message, or drop an email. We will help you
            find the right table for your evening.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <ButtonLink href={site.phoneHref} className="gap-2">
              <Phone className="h-4 w-4" aria-hidden="true" />
              Call to reserve
            </ButtonLink>
            <ButtonLink
              href={site.whatsappHref}
              variant="light"
              target="_blank"
              rel="noopener noreferrer"
              className="gap-2"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp us
            </ButtonLink>
            <ButtonLink
              href={site.emailHref}
              variant="light"
              className="gap-2"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              Email us
            </ButtonLink>
          </div>
        </GsapReveal>

        <GsapReveal
          variant="scale"
          delay={0.1}
          className="rounded-[2rem] border border-white/15 bg-[#141210]/90 p-6 shadow-2xl shadow-black/40 sm:p-8"
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C59135]">
            Visit details
          </p>
          <div className="mt-5 space-y-4">
            {[
              {
                icon: Clock,
                label: "Hours",
                value: `${site.hoursLabel} · ${site.hours}`,
              },
              {
                icon: MapPin,
                label: "Find us",
                value: site.address.full,
                href: site.mapLink,
                external: true,
              },
              {
                icon: Phone,
                label: "Call us",
                value: site.phone,
                href: site.phoneHref,
              },
              {
                icon: Mail,
                label: "Email",
                value: site.email,
                href: site.emailHref,
              },
            ].map(({ icon: Icon, label, value, href, external }) => (
              <div
                key={label}
                className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4"
              >
                <Icon
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#C59135]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75">
                    {label}
                  </p>
                  {href ? (
                    <a
                      href={href}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noopener noreferrer" : undefined}
                      className="link-underline mt-0.5 inline-block text-sm text-white/90"
                    >
                      {value}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-sm text-white/90">{value}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 text-xs leading-relaxed text-white/70">
            Large groups and private celebrations are welcome. Call us for
            banquet arrangements and custom menus.
          </p>
        </GsapReveal>
      </div>
    </section>
  );
}
