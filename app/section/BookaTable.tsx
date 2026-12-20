"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, Clock, MapPin } from "lucide-react";
import { GsapReveal } from "../components/motion/GsapReveal";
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
      className="relative overflow-hidden bg-[#0B0A08] py-20 text-white sm:py-28 lg:py-36"
    >
      <Image
        src="/assets/restuarant-img/hero-poster.jpg"
        alt=""
        fill
        sizes="100vw"
        className="photo-grade object-cover opacity-30"
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0B0A08]/95 via-[#0B0A08]/80 to-[#0B0A08]/55" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A08] via-transparent to-[#0B0A08]/60" />

      <div className="container-x relative z-10 grid gap-14 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-20">
        <GsapReveal variant="slide-left">
          <p className="eyebrow text-brass-ink">
            <span className="eyebrow-line" aria-hidden="true" />
            Reservations
          </p>
          <h2 className="display mt-7 max-w-xl text-[2.8rem] leading-[1.02] text-white sm:text-5xl lg:text-6xl">
            Your table above the city is{" "}
            <em className="signature text-brass-ink">waiting.</em>
          </h2>
          <p className="mt-6 max-w-md text-sm font-light leading-[1.9] text-white/65 sm:text-base">
            Share a few details and send a reservation enquiry directly to our
            team. We will confirm availability with you.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-white/15 py-5 text-[10px] font-medium uppercase tracking-[0.24em]">
            <a
              href={site.phoneHref}
              className="link-underline inline-flex min-h-[44px] items-center text-white/85 transition-colors hover:text-white"
            >
              Call to reserve
            </a>
            <span className="h-3 w-px bg-white/20" aria-hidden="true" />
            <a
              href={site.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline inline-flex min-h-[44px] items-center text-white/85 transition-colors hover:text-white"
            >
              WhatsApp
            </a>
            <span className="h-3 w-px bg-white/20" aria-hidden="true" />
            <a
              href={site.emailHref}
              className="link-underline inline-flex min-h-[44px] items-center text-white/85 transition-colors hover:text-white"
            >
              Email
            </a>
          </div>

          <div className="mt-7 space-y-4 text-sm font-light text-white/65">
            <a
              href={site.mapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-start gap-3 transition-colors hover:text-white"
            >
              <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-brass-ink" aria-hidden="true" />
              <span>{site.address.full}</span>
              <ArrowUpRight className="mt-1 h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
            <p className="flex items-center gap-3">
              <Clock className="h-3.5 w-3.5 shrink-0 text-brass-ink" aria-hidden="true" />
              {site.hoursLabel} · {site.hours}
            </p>
          </div>
        </GsapReveal>

        <GsapReveal
          variant="scale"
          delay={0.1}
          className="border border-white/15 bg-[#0B0A08]/85 p-6 backdrop-blur-sm sm:p-10"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/15 pb-6">
            <div>
              <p className="eyebrow text-brass-ink">Reservation enquiry</p>
              <h3 className="display mt-3 text-3xl text-white sm:text-4xl">
                Set the evening in motion.
              </h3>
            </div>
            <span className="mb-1 text-[9px] font-medium uppercase tracking-[0.24em] text-white/45">
              No payment required
            </span>
          </div>

          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
              <label className="block text-[9px] font-medium uppercase tracking-[0.24em] text-white/55">
                Your name
                <input
                  className="field-dark mt-2"
                  name="name"
                  autoComplete="name"
                  placeholder="Name"
                  required
                />
              </label>
              <label className="block text-[9px] font-medium uppercase tracking-[0.24em] text-white/55">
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
              <label className="block text-[9px] font-medium uppercase tracking-[0.24em] text-white/55">
                Preferred date
                <input
                  className="field-dark mt-2 [color-scheme:dark]"
                  name="date"
                  type="date"
                  required
                />
              </label>
              <label className="block text-[9px] font-medium uppercase tracking-[0.24em] text-white/55">
                Preferred time
                <input
                  className="field-dark mt-2 [color-scheme:dark]"
                  name="time"
                  type="time"
                  required
                />
              </label>
              <label className="block text-[9px] font-medium uppercase tracking-[0.24em] text-white/55">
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
              <label className="block text-[9px] font-medium uppercase tracking-[0.24em] text-white/55">
                Occasion
                <input
                  className="field-dark mt-2"
                  name="occasion"
                  value={occasion}
                  onChange={(event) => setOccasion(event.target.value)}
                  placeholder="Dinner, birthday, anniversary"
                />
              </label>
            </div>

            <label className="block text-[9px] font-medium uppercase tracking-[0.24em] text-white/55">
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
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <p className="text-[11px] font-light leading-relaxed text-white/45" aria-live="polite">
              {requestStatus ||
                "Your details are placed into a WhatsApp message. The restaurant team must confirm availability before your reservation is final."}
            </p>
          </form>
        </GsapReveal>
      </div>
    </section>
  );
}
