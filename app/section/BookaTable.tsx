"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { ButtonLink } from "../components/ui/ButtonLink";
import { AnimeBackdrop } from "../components/anime/AnimeBackdrop";
import { site } from "@/lib/site";
import type { BookingPrefill } from "@/lib/booking";

function localDateValue() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

export default function BookingSection() {
  const [occasion, setOccasion] = useState("");
  const [message, setMessage] = useState("");
  const [requestStatus, setRequestStatus] = useState("");

  useEffect(() => {
    const applyPrefill = (event: Event) => {
      const detail = (event as CustomEvent<BookingPrefill>).detail;
      if (!detail) return;
      if (detail.occasion) setOccasion(detail.occasion);
      if (detail.message) setMessage(detail.message);
      setRequestStatus("");
    };

    window.addEventListener("skyview:booking-prefill", applyPrefill);
    return () =>
      window.removeEventListener("skyview:booking-prefill", applyPrefill);
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const dateField = form.elements.namedItem("date");
    if (dateField instanceof HTMLInputElement) {
      dateField.min = localDateValue();
    }
    if (!form.reportValidity()) return;

    const values = new FormData(form);
    const details = [
      "Hello The SkyView Rooftop, I would like to enquire about a reservation.",
      "",
      "Name: " + String(values.get("name") ?? "").trim(),
      "Phone: " + String(values.get("phone") ?? "").trim(),
      "Date: " + String(values.get("date") ?? ""),
      "Preferred time: " + String(values.get("time") ?? ""),
      "Guests: " + String(values.get("guests") ?? ""),
      "Occasion: " + (String(values.get("occasion") ?? "").trim() || "Dining"),
      "Additional details: " + (String(values.get("message") ?? "").trim() || "Not provided"),
      "",
      "Please confirm availability and any applicable details.",
    ];

    const whatsappUrl =
      site.whatsappHref + "?text=" + encodeURIComponent(details.join("\n"));
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    setRequestStatus(
      "Your enquiry details are prepared for WhatsApp. Send the message there so the team can check availability. This form does not confirm a reservation.",
    );
  };

  return (
    <section
      id="book"
      data-scene="7"
      className="relative overflow-hidden bg-midnight py-12 text-white sm:py-16 lg:py-20"
    >
      <Image
        src="/assets/restuarant-img/hero-poster.jpg"
        alt=""
        fill
        sizes="100vw"
        className="photo-grade object-cover opacity-45"
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-midnight/90 via-midnight/75 to-midnight/55" />
      <div className="absolute inset-0 bg-gradient-to-t from-midnight/80 via-transparent to-midnight/35" />
      <AnimeBackdrop variant="full" petalCount={8} className="z-[2]" />
      <div className="grain pointer-events-none absolute inset-0 z-[1] opacity-50" aria-hidden="true" />

      <div className="container-x relative z-10 grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-center lg:gap-12">
        <GsapReveal variant="slide-left">
          <p className="eyebrow text-sunset">
            <span className="text-sunset/80">08</span>
            <span className="eyebrow-line" aria-hidden="true" />
            Reservations
            <span className="hidden text-white/50 sm:inline">· 00:00 Chennai</span>
          </p>
          <h2 className="display mt-5 max-w-xl text-[2.8rem] leading-[0.98] text-white sm:text-5xl lg:text-6xl">
            Your table above the city is{" "}
            <em className="signature not-italic text-sunset">waiting.</em>
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/75">
            Share a few details and send a reservation enquiry directly to our
            team. We will confirm availability with you.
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
            <ButtonLink href={site.emailHref} variant="light" className="gap-2">
              <Mail className="h-4 w-4" aria-hidden="true" />
              Email us
            </ButtonLink>
          </div>

          <div className="mt-10 space-y-3 border-t border-white/15 pt-6 text-sm text-white/80">
            <a
              href={site.mapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-start gap-3 transition-colors hover:text-white"
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sunset" aria-hidden="true" />
              <span>{site.address.full}</span>
              <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
            <p className="flex items-center gap-3">
              <Clock className="h-4 w-4 shrink-0 text-sunset" aria-hidden="true" />
              {site.hoursLabel} · {site.hours}
            </p>
          </div>
        </GsapReveal>

        <GsapReveal
          variant="scale"
          delay={0.1}
          className="corner-ticks border border-white/15 bg-[#141210]/95 p-5 shadow-2xl shadow-black/40 [--tick-color:rgb(255_255_255/0.3)] sm:p-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sunset">
                Reservation enquiry
              </p>
              <h3 className="display mt-2 text-3xl text-white sm:text-4xl">
                Set the evening in motion.
              </h3>
            </div>
            <span className="mb-1 text-[10px] uppercase tracking-[0.16em] text-white/70">
              No payment required
            </span>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium text-white/85">
                Your name
                <input
                  className="field-dark mt-2"
                  name="name"
                  autoComplete="name"
                  placeholder="Name"
                  required
                />
              </label>
              <label className="block text-xs font-medium text-white/85">
                Mobile number
                <input
                  className="field-dark mt-2"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  pattern="[+]?[0-9\s()-]{8,18}"
                  title="Enter a valid phone number."
                  placeholder="+91 00000 00000"
                  required
                />
              </label>
              <label className="block text-xs font-medium text-white/85">
                Preferred date
                <input
                  className="field-dark mt-2 [color-scheme:dark]"
                  name="date"
                  type="date"
                  required
                />
              </label>
              <label className="block text-xs font-medium text-white/85">
                Preferred time
                <input
                  className="field-dark mt-2 [color-scheme:dark]"
                  name="time"
                  type="time"
                  required
                />
              </label>
              <label className="block text-xs font-medium text-white/85">
                Number of guests
                <input
                  className="field-dark mt-2"
                  name="guests"
                  type="number"
                  min={1}
                  defaultValue={2}
                  required
                />
              </label>
              <label className="block text-xs font-medium text-white/85">
                Occasion
                <input
                  className="field-dark mt-2"
                  name="occasion"
                  value={occasion}
                  onChange={(event) => setOccasion(event.target.value)}
                  placeholder="Dinner, birthday, anniversary…"
                />
              </label>
            </div>

            <label className="block text-xs font-medium text-white/85">
              Additional details
              <textarea
                className="field-dark mt-2 min-h-24 resize-y py-3"
                name="message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Any preferences or details we should know?"
                rows={3}
              />
            </label>

            <button
              type="submit"
              className="btn-primary w-full justify-between px-6"
            >
              Prepare WhatsApp enquiry
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <p
              className="text-xs leading-relaxed text-white/65"
              aria-live="polite"
            >
              {requestStatus ||
                "Your details are placed into a WhatsApp message. The restaurant team must confirm availability before your reservation is final."}
            </p>
          </form>
        </GsapReveal>
      </div>
    </section>
  );
}
