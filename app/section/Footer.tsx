"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { GsapStagger } from "../components/motion/GsapStagger";
import { ButtonLink } from "../components/ui/ButtonLink";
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
      <div className="container-x">
        <div className="flex flex-col gap-10 pb-16 pt-20 sm:pt-28 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-line" aria-hidden="true" />
              One last thing
            </p>
            <h2 className="display mt-6 max-w-2xl text-4xl leading-[1.02] text-ink sm:text-5xl lg:text-6xl">
              Stay for one{" "}
              <em className="signature text-brass-ink">more.</em>
            </h2>
            <p className="mt-5 max-w-lg text-sm font-light leading-[1.9] text-muted sm:text-base">
              The skyline is better with a table, a long dinner and nowhere
              else to be. Reserve your evening above Ambattur.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
            <ButtonLink href="#book" className="group">
              Reserve a table
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </ButtonLink>
            <ButtonLink href={site.phoneHref} variant="secondary">
              Call us
            </ButtonLink>
          </div>
        </div>

        <div className="grid gap-12 border-t border-line/15 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <a
              href="#home"
              className="inline-flex min-h-[44px] items-center gap-3"
              aria-label="The SkyView Rooftop, back to top"
            >
              <span className="relative h-12 w-12 overflow-hidden rounded-full border border-line/20">
                <Image
                  src="/assets/images/logo-black.png"
                  alt=""
                  width={48}
                  height={48}
                  className="h-full w-full object-cover dark:hidden"
                />
                <Image
                  src="/assets/images/logo-white.png"
                  alt=""
                  width={48}
                  height={48}
                  className="hidden h-full w-full object-cover dark:block"
                />
              </span>
              <span className="flex flex-col leading-none">
                <span className="signature text-[30px] leading-none text-ink">
                  The SkyView
                </span>
                <span className="mt-1.5 text-[8px] font-medium uppercase tracking-[0.34em] text-muted">
                  Rooftop · Chennai
                </span>
              </span>
            </a>

            <p className="mt-7 max-w-sm text-sm font-light leading-[1.9] text-muted">
              A rooftop multicuisine restaurant above Ambattur. Five cuisines,
              skyline views and a room for the moments that matter.
            </p>

            <p
              className="mt-6 inline-flex items-center gap-2.5 text-[9px] font-medium uppercase tracking-[0.26em] text-muted"
              title={`${site.hoursLabel} · ${site.hours}`}
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  openNow ? "bg-brass" : "bg-muted/50"
                }`}
                aria-hidden="true"
              />
              {openNow === null
                ? `${site.hoursLabel} · ${site.hours}`
                : openNow
                  ? `Open now · closes ${site.hoursRange.closesAt}`
                  : `Closed · opens ${site.hoursRange.opensAt}`}
            </p>
          </div>

          <nav className="lg:col-span-3" aria-label="Footer">
            <h3 className="text-[9px] font-medium uppercase tracking-[0.3em] text-brass-ink">
              Explore
            </h3>
            <GsapStagger className="mt-5 flex flex-col" stagger={0.05}>
              {footerLinks.map((item) => (
                <motion.a
                  key={item.href}
                  href={item.href}
                  variants={fadeUp}
                  className="group flex min-h-[44px] items-center justify-between gap-4 border-b border-line/10 py-2 text-sm font-light text-ink/75 transition-colors hover:text-ink"
                >
                  {item.label}
                  <ArrowUpRight
                    className="h-3 w-3 text-muted transition-all duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brass-ink"
                    aria-hidden="true"
                  />
                </motion.a>
              ))}
            </GsapStagger>
          </nav>

          <div className="lg:col-span-2">
            <h3 className="text-[9px] font-medium uppercase tracking-[0.3em] text-brass-ink">
              Visit
            </h3>
            <address className="mt-5 space-y-1 text-sm font-light not-italic leading-[1.9] text-muted">
              <p>{site.address.line1}</p>
              <p>{site.address.line2}</p>
              <p>{site.address.line3}</p>
            </address>
            <a
              href={site.mapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline mt-4 inline-flex min-h-[44px] items-center text-[9px] font-medium uppercase tracking-[0.24em] text-brass-ink transition-colors hover:text-ink"
            >
              Get directions
            </a>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-[9px] font-medium uppercase tracking-[0.3em] text-brass-ink">
              Contact
            </h3>
            <ul className="mt-5 space-y-2 text-sm font-light">
              <li>
                <a
                  href={site.phoneHref}
                  className="link-underline inline-flex min-h-[44px] items-center text-muted transition-colors hover:text-ink"
                >
                  {site.phone}
                </a>
              </li>
              <li>
                <a
                  href={site.emailHref}
                  className="link-underline inline-flex min-h-[44px] items-center break-all text-muted transition-colors hover:text-ink"
                >
                  {site.email}
                </a>
              </li>
              <li className="pt-1 text-muted">{site.hours}</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-5 border-t border-line/10 py-6 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-[11px] font-light leading-relaxed text-muted">
            © {currentYear} {site.legalName}. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
            {(Object.keys(policies) as PolicyKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => openPolicy(key)}
                className="min-h-[44px] px-3 text-[9px] font-medium uppercase tracking-[0.24em] text-muted transition-colors hover:text-ink"
              >
                {policies[key].label}
              </button>
            ))}
            <span className="mx-1 hidden h-3 w-px bg-line/15 sm:block" aria-hidden="true" />
            <a
              href="#home"
              className="group inline-flex min-h-[44px] items-center gap-1.5 px-3 text-[9px] font-medium uppercase tracking-[0.24em] text-muted transition-colors hover:text-ink"
            >
              Back to top
              <ArrowUp
                className="h-3 w-3 transition-transform duration-500 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>

          <p className="pr-16 text-[9px] font-medium uppercase tracking-[0.24em] text-muted lg:pr-14">
            Crafted with care by Rocky
          </p>
        </div>
      </div>

      {/* Closing wordmark, bled off the base of the page. */}
      <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden">
        <p className="signature -mb-[0.24em] whitespace-nowrap text-center text-[clamp(4.5rem,15vw,14rem)] leading-[0.8] text-ink/[0.055]">
          The SkyView
        </p>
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
