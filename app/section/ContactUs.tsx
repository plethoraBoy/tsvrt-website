"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
import {
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
} from "react";
import { Reveal } from "../components/motion/Reveal";
import { Button } from "../components/ui/ButtonLink";
import { SectionHeading } from "../components/ui/SectionHeading";
import { useToast } from "../components/providers/ToastProvider";
import { site } from "@/lib/site";
import { springs } from "@/lib/motion";
import { cn } from "@/utils/utils";

type ContactForm = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

type ContactErrors = Partial<Record<keyof ContactForm, string>>;

const initialForm: ContactForm = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactSection() {
  const [form, setForm] = useState<ContactForm>(initialForm);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const { toast } = useToast();

  const validateField = (name: keyof ContactForm, value: string): string => {
    switch (name) {
      case "name":
        return value.trim().length < 2 ? "Please tell us your name." : "";
      case "email":
        return emailPattern.test(value.trim()) ? "" : "Enter a valid email address.";
      case "subject":
        return value.trim().length < 3 ? "Add a short subject." : "";
      case "message":
        return value.trim().length < 10
          ? "Tell us a little more so we can help."
          : "";
      default:
        return "";
    }
  };

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    if (status === "error") setStatus("idle");
  };

  const handleBlur = (
    event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = event.target;
    const message = validateField(name as keyof ContactForm, value);
    setErrors((current) => ({ ...current, [name]: message || undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: ContactErrors = {};
    (Object.keys(form) as (keyof ContactForm)[]).forEach((field) => {
      const message = validateField(field, form[field]);
      if (message) nextErrors[field] = message;
    });

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const first = Object.keys(nextErrors)[0];
      document.getElementById(`contact-${first}`)?.focus();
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
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error("Request failed");

      setForm(initialForm);
      setErrors({});
      setStatus("sent");
      toast({
        title: "Message sent",
        description: "Thank you — we will reply within 24 hours.",
        variant: "success",
      });
    } catch {
      setStatus("error");
      toast({
        title: "We could not send that",
        description: `Please try again, or email ${site.email}.`,
        variant: "error",
      });
    }
  };

  const errorClass = (field: keyof ContactForm) =>
    errors[field] ? "border-rose-400/60 focus:border-rose-400 focus:ring-rose-400/25" : "";

  return (
    <section id="contact-us" className="relative overflow-hidden bg-canvas section-y">
      <div
        className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-brass/[0.06] blur-3xl"
        aria-hidden="true"
      />
      <div className="container-x">
        <SectionHeading
          index="08"
          label="Contact"
          title={
            <>
              Find us above{" "}
              <em className="signature not-italic text-brass">Ambattur.</em>
            </>
          }
          description="Questions about the menu, a reservation or a celebration? Send us a note, call us, or simply come up."
          className="max-w-3xl"
        />

        <div className="mt-10 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="grid gap-4">
            <Reveal className="rounded-[2rem] border border-line/10 bg-surface p-6" amount={0.15}>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-brass/20 bg-brass/10 text-brass">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-ink">Visit us</h3>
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
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-brass transition-colors hover:text-brass-bright"
              >
                Get directions
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Reveal>

            <div className="grid gap-4 sm:grid-cols-2">
              <Reveal className="rounded-[2rem] border border-line/10 bg-surface p-6" amount={0.15}>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-brass/20 bg-brass/10 text-brass">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-ink">Hours</h3>
                <p className="mt-2 text-sm text-muted">{site.hoursLabel}</p>
                <p className="mt-1 text-sm font-medium text-ink">{site.hours}</p>
              </Reveal>

              <Reveal className="rounded-[2rem] border border-line/10 bg-surface p-6" amount={0.15}>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-brass/20 bg-brass/10 text-brass">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-ink">Talk to us</h3>
                <a href={site.phoneHref} className="link-underline mt-2 block text-sm text-muted hover:text-ink">
                  {site.phone}
                </a>
                <a href={site.emailHref} className="link-underline mt-1 block truncate text-sm text-muted hover:text-ink">
                  {site.email}
                </a>
              </Reveal>
            </div>

            <Reveal className="overflow-hidden rounded-[2rem] border border-line/10 bg-surface" amount={0.1}>
              <iframe
                src={site.mapEmbed}
                title="The SkyView Rooftop location on Google Maps"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                className="h-64 w-full grayscale-[35%] contrast-[0.95] transition-all duration-500 hover:grayscale-0 sm:h-72"
              />
            </Reveal>
          </div>

          <Reveal
            className="rounded-[2rem] border border-line/10 bg-surface p-5 shadow-sm sm:p-8"
            delay={0.08}
            amount={0.1}
          >
            <AnimatePresence mode="wait" initial={false}>
              {status === "sent" ? (
                <motion.div
                  key="sent"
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
                    className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-500"
                  >
                    <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                  </motion.span>
                  <h3 className="display mt-6 text-3xl text-ink">Message sent</h3>
                  <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
                    Thank you for writing to us. We will reply within 24 hours —
                    usually much sooner.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Button type="button" variant="secondary" onClick={() => setStatus("idle")}>
                      Send another message
                    </Button>
                    <a href={site.phoneHref} className="btn-primary gap-2 px-5 text-xs uppercase tracking-[0.14em]">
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
                  className="grid gap-4"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-line/10 pb-4">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brass">
                        Send a message
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        We reply within 24 hours.
                      </p>
                    </div>
                    <Send className="h-5 w-5 text-muted" aria-hidden="true" />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                        Your name
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        value={form.name}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? "contact-name-error" : undefined}
                        placeholder="Full name"
                        className={cn("field", errorClass("name"))}
                      />
                      {errors.name ? (
                        <p id="contact-name-error" className="mt-1.5 flex items-center gap-1 text-xs text-rose-500">
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          {errors.name}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                        Email
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={form.email}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? "contact-email-error" : undefined}
                        placeholder="you@example.com"
                        className={cn("field", errorClass("email"))}
                      />
                      {errors.email ? (
                        <p id="contact-email-error" className="mt-1.5 flex items-center gap-1 text-xs text-rose-500">
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          {errors.email}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      required
                      value={form.subject}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(errors.subject)}
                      aria-describedby={errors.subject ? "contact-subject-error" : undefined}
                      placeholder="Reservation, private event, feedback…"
                      className={cn("field", errorClass("subject"))}
                    />
                    {errors.subject ? (
                      <p id="contact-subject-error" className="mt-1.5 flex items-center gap-1 text-xs text-rose-500">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        {errors.subject}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={5}
                      required
                      value={form.message}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? "contact-message-error" : undefined}
                      placeholder="Tell us what you have in mind…"
                      className={cn("field min-h-[132px] resize-none py-3", errorClass("message"))}
                    />
                    {errors.message ? (
                      <p id="contact-message-error" className="mt-1.5 flex items-center gap-1 text-xs text-rose-500">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        {errors.message}
                      </p>
                    ) : null}
                  </div>

                  <div aria-live="polite">
                    {status === "error" ? (
                      <p className="flex items-center gap-2 text-sm text-rose-500">
                        <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        We could not send that. Please try again or email us.
                      </p>
                    ) : null}
                  </div>

                  <Button type="submit" disabled={status === "sending"} className="w-full gap-2">
                    {status === "sending" ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Sending message…
                      </>
                    ) : (
                      <>
                        Send message
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </Button>

                  <p className="text-center text-[11px] leading-relaxed text-muted">
                    Or email us directly at{" "}
                    <a href={site.emailHref} className="link-underline text-ink">
                      {site.email}
                    </a>
                    .
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
