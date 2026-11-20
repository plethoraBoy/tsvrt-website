"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  Users,
} from "lucide-react";
import {
  useEffect,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
} from "react";
import { Reveal } from "../components/motion/Reveal";
import { Button } from "../components/ui/ButtonLink";
import { useToast } from "../components/providers/ToastProvider";
import { site } from "@/lib/site";
import type { BookingPrefill } from "@/lib/booking";
import { springs } from "@/lib/motion";
import { cn } from "@/utils/utils";

type BookingForm = {
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  people: string;
  occasion: string;
  message: string;
};

type FormErrors = Partial<Record<keyof BookingForm, string>>;

const initialForm: BookingForm = {
  name: "",
  email: "",
  phone: "",
  date: "",
  time: "",
  people: "2",
  occasion: "Just dinner",
  message: "",
};

const occasionOptions = [
  "Just dinner",
  "Birthday",
  "Anniversary",
  "Corporate event",
  "Private celebration",
  "Baby shower",
  "Family gathering",
  "Romantic dinner",
  "Other",
];

function mapOccasion(value?: string) {
  if (!value) return undefined;
  const normalized = value.toLowerCase();
  if (normalized.includes("baby")) return "Baby shower";
  if (normalized.includes("corporate")) return "Corporate event";
  if (normalized.includes("birthday")) return "Birthday";
  if (normalized.includes("family")) return "Family gathering";
  if (normalized.includes("romantic") || normalized.includes("two"))
    return "Romantic dinner";
  if (
    normalized.includes("private") ||
    normalized.includes("banquet") ||
    normalized.includes("party")
  )
    return "Private celebration";
  if (normalized.includes("anniversary")) return "Anniversary";
  if (normalized.includes("dinner")) return "Just dinner";
  return "Other";
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  if (Number.isNaN(hours)) return value;
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes ?? 0).padStart(2, "0")} ${suffix}`;
}

export default function BookingSection() {
  const [form, setForm] = useState<BookingForm>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [submitted, setSubmitted] = useState<BookingForm | null>(null);
  const minDate = new Date().toISOString().slice(0, 10);
  const { toast } = useToast();

  useEffect(() => {
    const onPrefill = (event: Event) => {
      const detail = (event as CustomEvent<BookingPrefill>).detail;
      if (!detail) return;
      const occasion = mapOccasion(detail.occasion);
      setForm((current) => ({
        ...current,
        occasion: occasion ?? current.occasion,
        message: detail.message ?? current.message,
      }));
      setErrors((current) => ({ ...current, occasion: undefined, message: undefined }));
      setStatus("idle");
      toast({
        title: "Details added to your reservation",
        description: "Choose a date and time to finish your request.",
        variant: "info",
      });
    };

    window.addEventListener("skyview:booking-prefill", onPrefill);
    return () => window.removeEventListener("skyview:booking-prefill", onPrefill);
  }, [toast]);

  const validateField = (name: keyof BookingForm, value: string): string => {
    switch (name) {
      case "name":
        return value.trim().length < 2 ? "Please tell us your name." : "";
      case "email":
        return emailPattern.test(value.trim())
          ? ""
          : "Enter a valid email address.";
      case "phone":
        return value.replace(/\D/g, "").length < 7
          ? "Enter a phone number we can reach you on."
          : "";
      case "date":
        if (!value) return "Choose a date.";
        if (minDate && value < minDate) return "Choose today or a future date.";
        return "";
      case "time":
        if (!value) return "Choose a time.";
        if (value < "12:00" || value > "23:00")
          return "We serve from 12:00 PM to 11:00 PM.";
        return "";
      default:
        return "";
    }
  };

  const validateAll = () => {
    const nextErrors: FormErrors = {};
    (["name", "email", "phone", "date", "time"] as const).forEach((field) => {
      const message = validateField(field, form[field]);
      if (message) nextErrors[field] = message;
    });
    return nextErrors;
  };

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    if (status !== "idle") setStatus("idle");
  };

  const handleBlur = (
    event: FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = event.target;
    if (!["name", "email", "phone", "date", "time"].includes(name)) return;
    const message = validateField(name as keyof BookingForm, value);
    setErrors((current) => ({ ...current, [name]: message || undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateAll();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const first = Object.keys(nextErrors)[0];
      document.getElementById(`booking-${first}`)?.focus();
      toast({
        title: "Check the highlighted fields",
        description: "A few details are missing or need another look.",
        variant: "error",
      });
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          subject: `Table reservation — ${form.people} guests · ${form.occasion}`,
        }),
      });
      if (!response.ok) throw new Error("Request failed");

      setSubmitted(form);
      setForm(initialForm);
      setErrors({});
      setStatus("sent");
      toast({
        title: "Reservation request sent",
        description: "We will confirm your table by email shortly.",
        variant: "success",
      });
    } catch {
      setStatus("error");
      toast({
        title: "We could not send that",
        description: `Please try again, or call us on ${site.phone}.`,
        variant: "error",
      });
    }
  };

  const resetForm = () => {
    setForm(initialForm);
    setErrors({});
    setSubmitted(null);
    setStatus("idle");
  };

  const errorClass = (field: keyof BookingForm) =>
    errors[field] ? "border-rose-400/60 focus:border-rose-400 focus:ring-rose-400/25" : "";

  return (
    <section
      id="book"
      className="relative overflow-hidden bg-[#0c0b09] py-20 text-white sm:py-24 lg:py-32"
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

      <div className="container-x relative z-10 grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
        <Reveal variant="slideFromLeft" amount={0.2}>
          <p className="eyebrow text-[#e8cb8c]">
            <span className="text-[#e8cb8c]/60">07</span>
            <span className="eyebrow-line bg-[#e8cb8c]/50" aria-hidden="true" />
            Reservations
          </p>
          <h2 className="display mt-5 max-w-xl text-[2.8rem] leading-[0.98] text-white sm:text-5xl lg:text-6xl">
            Your table above the city is{" "}
            <em className="signature not-italic text-[#e8cb8c]">waiting.</em>
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
            Tell us when you are coming and how many you are bringing. We will
            confirm your rooftop table by email.
          </p>

          <div className="mt-8 space-y-3">
            {[
              { icon: Clock, label: "Hours", value: `${site.hoursLabel} · ${site.hours}` },
              { icon: MapPin, label: "Find us", value: "3rd Floor, Ambattur Red Hills Road" },
              { icon: Phone, label: "Prefer to call?", value: site.phone, href: site.phoneHref },
            ].map(({ icon: Icon, label, value, href }) => (
              <div
                key={label}
                className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm"
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#e8cb8c]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75">
                    {label}
                  </p>
                  {href ? (
                    <a
                      href={href}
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

          <p className="mt-6 flex items-center gap-2 text-xs text-white/75">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Large groups and celebrations welcome.
          </p>
        </Reveal>

        <Reveal
          variant="zoomIn"
          className="rounded-[2rem] border border-white/15 bg-white/[0.07] p-5 shadow-2xl shadow-black/40 backdrop-blur-2xl sm:p-8"
          delay={0.1}
          amount={0.15}
        >
          <AnimatePresence mode="wait" initial={false}>
            {status === "sent" && submitted ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={springs.soft}
                className="flex min-h-[420px] flex-col items-center justify-center py-8 text-center"
              >
                <motion.span
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={springs.springy}
                  className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                >
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                </motion.span>
                <h3 className="display mt-6 text-3xl text-white">Request received</h3>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">
                  Thank you, {submitted.name.split(" ")[0]}. We will confirm your
                  table for {submitted.people}{" "}
                  {submitted.people === "1" ? "guest" : "guests"} on{" "}
                  {formatDate(submitted.date)} at {formatTime(submitted.time)} by
                  email.
                </p>
                <div className="mt-6 w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75">
                    Your request
                  </p>
                  <dl className="mt-2 space-y-1.5 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-white/75">Occasion</dt>
                      <dd className="text-right text-white/90">{submitted.occasion}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-white/75">Email</dt>
                      <dd className="truncate text-right text-white/90">{submitted.email}</dd>
                    </div>
                  </dl>
                </div>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button type="button" variant="light" onClick={resetForm}>
                    Make another reservation
                  </Button>
                  <a
                    href={site.phoneHref}
                    className="btn-light gap-2 px-5 text-xs uppercase tracking-[0.14em]"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    Call us
                  </a>
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={springs.soft}
                onSubmit={handleSubmit}
                noValidate
                className="grid gap-4 sm:grid-cols-2"
              >
                <div className="sm:col-span-2 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8cb8c]">
                      Reservation request
                    </p>
                    <p className="mt-1 text-xs text-white/75">
                      No prepayment. We confirm by email.
                    </p>
                  </div>
                  <CalendarDays className="h-5 w-5 text-white/70" aria-hidden="true" />
                </div>

                <div>
                  <label htmlFor="booking-name" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Your name
                  </label>
                  <input
                    id="booking-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={form.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "booking-name-error" : undefined}
                    placeholder="Full name"
                    className={cn("field-dark", errorClass("name"))}
                  />
                  {errors.name ? (
                    <p id="booking-name-error" className="mt-1.5 flex items-center gap-1 text-xs text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="booking-phone" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Phone
                  </label>
                  <input
                    id="booking-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={form.phone}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? "booking-phone-error" : undefined}
                    placeholder="+91 98765 43210"
                    className={cn("field-dark", errorClass("phone"))}
                  />
                  {errors.phone ? (
                    <p id="booking-phone-error" className="mt-1.5 flex items-center gap-1 text-xs text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {errors.phone}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="booking-email" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Email
                  </label>
                  <input
                    id="booking-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "booking-email-error" : undefined}
                    placeholder="you@example.com"
                    className={cn("field-dark", errorClass("email"))}
                  />
                  {errors.email ? (
                    <p id="booking-email-error" className="mt-1.5 flex items-center gap-1 text-xs text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {errors.email}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="booking-people" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Guests
                  </label>
                  <select
                    id="booking-people"
                    name="people"
                    value={form.people}
                    onChange={handleChange}
                    className="field-dark appearance-none"
                  >
                    {Array.from({ length: 12 }, (_, index) => String(index + 1)).map((count) => (
                      <option key={count} value={count} className="bg-neutral-900">
                        {count} {count === "1" ? "guest" : "guests"}
                      </option>
                    ))}
                    <option value="12+" className="bg-neutral-900">12+ guests</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="booking-date" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Date
                  </label>
                  <input
                    id="booking-date"
                    name="date"
                    type="date"
                    required
                    min={minDate || undefined}
                    value={form.date}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.date)}
                    aria-describedby={errors.date ? "booking-date-error" : undefined}
                    className={cn("field-dark [color-scheme:dark]", errorClass("date"))}
                  />
                  {errors.date ? (
                    <p id="booking-date-error" className="mt-1.5 flex items-center gap-1 text-xs text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {errors.date}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="booking-time" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Time
                  </label>
                  <input
                    id="booking-time"
                    name="time"
                    type="time"
                    required
                    min="12:00"
                    max="23:00"
                    value={form.time}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    aria-invalid={Boolean(errors.time)}
                    aria-describedby={errors.time ? "booking-time-error" : undefined}
                    className={cn("field-dark [color-scheme:dark]", errorClass("time"))}
                  />
                  {errors.time ? (
                    <p id="booking-time-error" className="mt-1.5 flex items-center gap-1 text-xs text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {errors.time}
                    </p>
                  ) : null}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="booking-occasion" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Occasion
                  </label>
                  <select
                    id="booking-occasion"
                    name="occasion"
                    value={form.occasion}
                    onChange={handleChange}
                    className="field-dark appearance-none"
                  >
                    {occasionOptions.map((option) => (
                      <option key={option} value={option} className="bg-neutral-900">
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="booking-message" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Anything we should know?{" "}
                    <span className="font-normal normal-case tracking-normal text-white/70">
                      optional
                    </span>
                  </label>
                  <textarea
                    id="booking-message"
                    name="message"
                    rows={3}
                    value={form.message}
                    onChange={handleChange}
                    placeholder="Dietary needs, preferred seating, a surprise to plan…"
                    className="field-dark min-h-[96px] resize-none py-3"
                  />
                </div>

                <div className="sm:col-span-2" aria-live="polite">
                  {status === "error" ? (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2 text-sm text-rose-300"
                    >
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      We could not send that. Please try again or call us.
                    </motion.p>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  disabled={status === "sending"}
                  className="w-full gap-2 sm:col-span-2"
                >
                  {status === "sending" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Sending request…
                    </>
                  ) : (
                    <>
                      Request a table
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </Button>

                <p className="text-center text-[11px] leading-relaxed text-white/70 sm:col-span-2">
                  We only use these details to confirm your table.
                </p>
              </motion.form>
            )}
          </AnimatePresence>
        </Reveal>
      </div>
    </section>
  );
}
