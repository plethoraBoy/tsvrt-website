"use client";

import React, { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, Clock, Users, CheckCircle2, AlertCircle } from "lucide-react";
import { Reveal, Stagger } from "../components/motion/Reveal";
import { MotionButton } from "../components/motion/Pressable";
import { fadeIn, popoverVariants, springs } from "@/lib/motion";

type BookingForm = {
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  people: string;
  message: string;
};

const initialForm: BookingForm = {
  name: "",
  email: "",
  phone: "",
  date: "",
  time: "",
  people: "2",
  message: "",
};

const fieldClass =
  "w-full rounded-2xl border border-amber-400/20 bg-white/5 px-4 py-3 text-white placeholder:text-gray-500 transition-all duration-200 focus:border-amber-400/60 focus:outline-none focus:ring-2 focus:ring-amber-400/30 hover:border-amber-400/40";

const BookingSection: React.FC = () => {
  const [form, setForm] = useState<BookingForm>(initialForm);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [minDate, setMinDate] = useState("");
  const [validationMessage, setValidationMessage] = useState("");

  useEffect(() => {
    // Set on the client to avoid a server/client date mismatch.
    setMinDate(new Date().toISOString().slice(0, 10));
  }, []);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setValidationMessage("");
    if (status !== "idle") setStatus("idle");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("sending");
    setValidationMessage("");

    try {
      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, subject: `Table reservation - ${form.people} guests` }),
      });
      if (!response.ok) throw new Error("Request failed");

      setForm(initialForm);
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <section
      id="book"
      className="relative overflow-hidden bg-neutral-950 py-20 md:py-28"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(202,142,36,0.18),transparent_45%),radial-gradient(circle_at_85%_75%,rgba(212,167,106,0.12),transparent_45%)]"
        aria-hidden="true"
      />

      <div className="container relative mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
        <Reveal variant="slideFromLeft" amount={0.3}>
          <span className="mb-4 inline-block rounded-full border border-amber-400/30 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.2em] text-amber-400">
            Reservations
          </span>
          <h2 className="text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
            Book your table at{" "}
            <span className="bg-gradient-to-r from-amber-400 to-yellow-600 bg-clip-text text-transparent">
              SkyView
            </span>
          </h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-gray-300">
            Tell us when you are coming and how many you are bringing. We will
            confirm your rooftop table by email.
          </p>

          <Stagger className="mt-8 grid gap-3 text-sm text-gray-300 sm:grid-cols-2" stagger={0.08}>
            {[
              { icon: CalendarDays, text: "Open every day", span: "" },
              { icon: Clock, text: "12:00 PM - 11:00 PM", span: "" },
              { icon: Users, text: "Large groups and celebrations welcome", span: "sm:col-span-2" },
            ].map(({ icon: Icon, text, span }) => (
              <motion.div
                key={text}
                variants={fadeIn}
                className={`flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 ${span}`}
                whileHover={{ y: -3, scale: 1.02 }}
                transition={springs.soft}
              >
                <Icon className="h-5 w-5 shrink-0 text-amber-400" />
                <span>{text}</span>
              </motion.div>
            ))}
          </Stagger>
        </Reveal>

        <Reveal
          variant="zoomIn"
          className="rounded-3xl border border-amber-400/20 bg-white/[0.04] p-5 shadow-2xl backdrop-blur-xl sm:p-8"
          delay={0.1}
          amount={0.15}
        >
          <form
            onSubmit={handleSubmit}
            onInvalidCapture={(event) =>
              setValidationMessage((event.target as HTMLInputElement).validationMessage)
            }
            className="grid gap-4 sm:grid-cols-2"
          >
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-amber-400/90">
                Your name
              </span>
              <input name="name" type="text" autoComplete="name" required value={form.name} onChange={handleChange} placeholder="Full name" className={fieldClass} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-amber-400/90">
                Email
              </span>
              <input name="email" type="email" autoComplete="email" required value={form.email} onChange={handleChange} placeholder="you@example.com" className={fieldClass} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-amber-400/90">
                Phone
              </span>
              <input name="phone" type="tel" autoComplete="tel" required value={form.phone} onChange={handleChange} placeholder="+91 98765 43210" className={fieldClass} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-amber-400/90">
                Guests
              </span>
              <select name="people" value={form.people} onChange={handleChange} className={fieldClass}>
                {Array.from({ length: 12 }, (_, index) => String(index + 1)).map((count) => (
                  <option key={count} value={count} className="bg-neutral-900">
                    {count} {count === "1" ? "guest" : "guests"}
                  </option>
                ))}
                <option value="12+" className="bg-neutral-900">12+ guests</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-amber-400/90">
                Date
              </span>
              <input name="date" type="date" required min={minDate || undefined} value={form.date} onChange={handleChange} className={`${fieldClass} [color-scheme:dark]`} />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-amber-400/90">
                Time
              </span>
              <input name="time" type="time" required value={form.time} onChange={handleChange} className={`${fieldClass} [color-scheme:dark]`} />
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-amber-400/90">
                Anything we should know? (optional)
              </span>
              <textarea name="message" rows={3} value={form.message} onChange={handleChange} placeholder="Special occasion, dietary needs, preferred seating..." className={`${fieldClass} resize-none`} />
            </label>

            <div className="sm:col-span-2" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                {validationMessage && (
                  <motion.p
                    key="validation"
                    variants={popoverVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="flex items-center gap-2 text-sm text-amber-300"
                  >
                    <AlertCircle className="h-4 w-4" /> {validationMessage}
                  </motion.p>
                )}
                {!validationMessage && status === "sent" && (
                  <motion.p
                    key="sent"
                    variants={popoverVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="flex items-center gap-2 text-sm text-emerald-400"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Thank you! We will confirm your reservation shortly.
                  </motion.p>
                )}
                {!validationMessage && status === "error" && (
                  <motion.p
                    key="error"
                    variants={popoverVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="flex items-center gap-2 text-sm text-rose-400"
                  >
                    <AlertCircle className="h-4 w-4" /> We could not send that. Please try again or call us.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <MotionButton
              type="submit"
              disabled={status === "sending"}
              className="w-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-amber-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
            >
              {status === "sending" ? "Sending request..." : "Request a Table"}
            </MotionButton>
          </form>
        </Reveal>
      </div>
    </section>
  );
};

export default BookingSection;
