"use client";

import Image from "next/image";
import { motion } from "motion/react";
import {
  ArrowUp,
  ArrowUpRight,
  Clock,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { GsapStagger } from "../components/motion/GsapStagger";
import { ButtonLink } from "../components/ui/ButtonLink";
import { AnimeBackdrop } from "../components/anime/AnimeBackdrop";
import { Modal } from "../components/ui/Modal";
import { navItems, site } from "@/lib/site";
import { fadeUp } from "@/lib/motion";

type PolicyKey = "privacy" | "terms" | "cookies";

const policies: Record<
  PolicyKey,
  { label: string; title: string; description: string; body: string[] }
> = {
  privacy: {
    label: "Privacy",
    title: "Privacy policy",
    description: "How we handle the details you share with us.",
    body: [
      "When you send a reservation request or a message through this website, we collect the name, email address, phone number and any details you choose to include. We use them only to respond to your request and to prepare for your visit.",
      "We do not sell your details, and we do not use them for unrelated marketing. Reservation and enquiry emails are delivered through a secure email provider and are kept only as long as needed to serve you.",
      "You can ask us to correct or delete the details we hold by writing to info@skyviewrestaurant.com or calling +91 9080 226 632.",
    ],
  },
  terms: {
    label: "Terms",
    title: "Terms of service",
    description: "The short version of how reservations work.",
    body: [
      "Reservation requests submitted through this site are requests, not confirmed bookings. Our team confirms each table by email or phone. Please tell us about allergies, accessibility needs or special occasions when you book so we can prepare.",
      "Menu availability, opening hours and event arrangements can change. Prices are shown at the restaurant and may vary by season. For private events, the terms agreed with our events team take precedence.",
      "Please arrive within 15 minutes of your reservation time so we can hold your table. For larger groups or changes, call us on +91 9080 226 632.",
    ],
  },
  cookies: {
    label: "Cookies",
    title: "Cookie policy",
    description: "What this site stores on your device.",
    body: [
      "This website uses local storage only to remember your light or dark theme preference. It does not use advertising cookies or sell data to third parties.",
      "In production we use privacy-friendly Vercel Analytics and Speed Insights to understand aggregate page performance. These tools do not identify you personally.",
      "You can clear your theme preference at any time through your browser settings. The site will then return to its default dark appearance.",
    ],
  },
};

const footerLinks = navItems;

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [policy, setPolicy] = useState<PolicyKey | null>(null);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [openNow, setOpenNow] = useState<boolean | null>(null);

  // Live open/closed state, evaluated in the restaurant's own timezone so the
  // status dot marks a real state instead of decoration.
  useEffect(() => {
    const check = () => {
      const hour = Number(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          hourCycle: "h23",
        }).format(new Date()),
      );
      const { openHour, closeHour } = site.hoursRange;
      // closeHour < openHour when closing happens after midnight (e.g. 2 AM).
      const isOpen =
        closeHour > openHour
          ? hour >= openHour && hour < closeHour
          : hour >= openHour || hour < closeHour;
      setOpenNow(isOpen);
    };
    check();
    const id = window.setInterval(check, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const activePolicy = policy ? policies[policy] : null;
  const closePolicy = useCallback(() => setPolicyOpen(false), []);
  const openPolicy = (key: PolicyKey) => {
    setPolicy(key);
    setPolicyOpen(true);
  };

  return (
    <footer className="relative overflow-hidden border-t border-line/10 bg-canvas">
      <div className="container-x pt-16 sm:pt-20">
        <GsapReveal
          className="corner-ticks relative overflow-hidden bg-midnight px-6 py-12 text-[#f4efe4] [--tick-color:rgb(255_255_255/0.35)] sm:px-10 sm:py-16"
          variant="fade-up"
        >
          <Image
            src="/assets/restuarant-img/hero-poster.jpg"
            alt=""
            fill
            sizes="100vw"
            className="photo-grade object-cover opacity-25"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-sunset/15 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-sakura/20 blur-3xl"
            aria-hidden="true"
          />
          <AnimeBackdrop variant="skyline" className="z-[3]" />
          <div className="grain pointer-events-none absolute inset-0" aria-hidden="true" />

          <div className="relative z-10 flex flex-col gap-9 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow text-sunset">
                <span className="text-sunset/80">10</span>
                <span className="eyebrow-line" aria-hidden="true" />
                One last thing
                <span className="hidden text-white/50 sm:inline">· 02:00 Chennai</span>
              </p>
              <h2 className="display mt-5 max-w-2xl text-4xl leading-[0.98] text-[#f4efe4] sm:text-5xl lg:text-6xl">
                Stay for one{" "}
                <em className="signature not-italic text-sunset">more.</em>
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/80 sm:text-base">
                The skyline is better with a table, a long dinner and nowhere
                else to be. Reserve your evening above Ambattur.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
              <ButtonLink href="#book" className="group">
                Reserve a table
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </ButtonLink>
              <ButtonLink
                href={site.phoneHref}
                variant="light"
                className="gap-2"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                Call us
              </ButtonLink>
            </div>
          </div>

          <p
            className="signature pointer-events-none absolute -bottom-8 right-2 select-none text-[7rem] leading-none text-[#f4efe4]/[0.045] sm:-bottom-12 sm:text-[11rem]"
            aria-hidden="true"
          >
            The SkyView
          </p>
        </GsapReveal>

        <div className="grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <a
              href="#home"
              className="inline-flex min-h-[44px] items-center gap-3 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brass-ink"
              aria-label="The SkyView Rooftop, back to top"
            >
              <span className="relative h-11 w-11 overflow-hidden rounded-full border border-line/15">
                <Image
                  src="/assets/images/logo-black.png"
                  alt=""
                  width={44}
                  height={44}
                  className="h-full w-full object-cover dark:hidden"
                />
                <Image
                  src="/assets/images/logo-white.png"
                  alt=""
                  width={44}
                  height={44}
                  className="hidden h-full w-full object-cover dark:block"
                />
              </span>
              <span className="flex flex-col leading-none">
                <span className="signature text-[28px] leading-none text-ink">
                  The SkyView
                </span>
                <span className="mt-1 text-[8px] font-semibold uppercase tracking-[0.26em] text-muted">
                  Rooftop · Chennai
                </span>
              </span>
            </a>

            <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted">
              A rooftop multicuisine restaurant above Ambattur. Five cuisines,
              skyline views and a room for the moments that matter.
            </p>

            <div
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-line/15 bg-surface px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted"
              title={`${site.hoursLabel} · ${site.hours}`}
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  openNow ? "bg-emerald-500" : "bg-muted/70"
                }`}
                aria-hidden="true"
              />
              {openNow === null
                ? `${site.hoursLabel} · ${site.hours}`
                : openNow
                  ? `Open now · closes ${site.hoursRange.closesAt}`
                  : `Closed · opens ${site.hoursRange.opensAt}`}
            </div>
          </div>

          <nav className="lg:col-span-3" aria-label="Footer">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brass-ink">
              Explore
            </h3>
            <GsapStagger className="mt-4 flex flex-col" stagger={0.05}>
              {footerLinks.map((item) => (
                <motion.a
                  key={item.href}
                  href={item.href}
                  variants={fadeUp}
                  className="group flex min-h-[44px] items-center justify-between gap-4 border-b border-line/10 py-2 text-sm text-ink/75 transition-colors hover:text-ink"
                >
                  <span className="flex items-baseline gap-3">
                    <span className="text-[9px] font-semibold tracking-[0.14em] text-muted">
                      {item.index}
                    </span>
                    {item.label}
                  </span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-muted transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brass-ink"
                    aria-hidden="true"
                  />
                </motion.a>
              ))}
            </GsapStagger>
          </nav>

          <div className="lg:col-span-2">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brass-ink">
              Visit
            </h3>
            <address className="mt-4 space-y-1 text-sm not-italic leading-relaxed text-muted">
              <p>{site.address.line1}</p>
              <p>{site.address.line2}</p>
              <p>{site.address.line3}</p>
            </address>
            <a
              href={site.mapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-brass-ink transition-colors hover:text-brass-deep"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Get directions
            </a>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brass-ink">
              Contact
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <a
                  href={site.phoneHref}
                  className="group flex min-h-[44px] items-center gap-2.5 text-muted transition-colors hover:text-ink"
                >
                  <Phone className="h-3.5 w-3.5 text-brass-ink" aria-hidden="true" />
                  <span className="link-underline">{site.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={site.emailHref}
                  className="group flex min-h-[44px] items-center gap-2.5 text-muted transition-colors hover:text-ink"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 text-brass-ink" aria-hidden="true" />
                  <span className="link-underline break-all">{site.email}</span>
                </a>
              </li>
              <li className="flex min-h-[44px] items-center gap-2.5 text-muted">
                <Clock className="h-3.5 w-3.5 shrink-0 text-brass-ink" aria-hidden="true" />
                <span>{site.hours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-5 border-t border-line/10 py-6 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-xs leading-relaxed text-muted">
            © {currentYear} {site.legalName}. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
            {(Object.keys(policies) as PolicyKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => openPolicy(key)}
                className="min-h-[44px] rounded-full px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted transition-colors hover:bg-ink/[0.04] hover:text-ink"
              >
                {policies[key].label}
              </button>
            ))}
            <span className="mx-1 hidden h-3 w-px bg-line/15 sm:block" aria-hidden="true" />
            <a
              href="#home"
              className="group inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
            >
              Back to top
              <ArrowUp
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>

          <p className="pr-16 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted lg:pr-14">
            Crafted with care by Rocky
          </p>
        </div>
      </div>

      <Modal
        open={policyOpen}
        onClose={closePolicy}
        title={activePolicy?.title ?? ""}
        description={activePolicy?.description}
      >
        {activePolicy?.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <p className="border-t border-line/10 pt-5 text-xs text-muted">
          Questions? Write to{" "}
          <a href={site.emailHref} className="link-underline text-ink">
            {site.email}
          </a>{" "}
          or call{" "}
          <a href={site.phoneHref} className="link-underline text-ink">
            {site.phone}
          </a>
          .
        </p>
      </Modal>
    </footer>
  );
}
