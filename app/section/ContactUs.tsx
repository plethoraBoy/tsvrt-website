/* eslint-disable react/no-unescaped-entities */
"use client";
import React, { useState, type ChangeEvent, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Reveal } from "../components/motion/Reveal";
import { MotionButton } from "../components/motion/Pressable";
import { popoverVariants } from "@/lib/motion";

const ContactSection: React.FC = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [validationMessage, setValidationMessage] = useState("");

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setValidationMessage("");
    setErrorMsg("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg("");
    setIsSent(false);
    try {
      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!response.ok) throw new Error("Request failed");

      setIsSent(true);
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch {
      setErrorMsg("Failed to send message. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const fieldClass =
    "w-full p-4 bg-white/5 border border-[#d4a76a]/20 rounded-full text-white placeholder-gray-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#d4a76a]/40 hover:border-[#d4a76a]/40";

  return (
    <section id="contact-us" className="py-16 relative overflow-hidden font-inter">
      <div
        className="absolute inset-0 z-0"
        aria-hidden="true"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm-43-7c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm63 32c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM34 90c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm56-76c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM12 86c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm28-65c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm23-11c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-9 60c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm29 22c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zM32 63c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm57-13c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-9-21c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM60 91c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM35 41c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM12 60c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2z' fill='%23d4a76a' fill-opacity='0.03' fill-rule='evenodd'/%3E%3C/svg%3E")`,
          backgroundSize: "300px 300px",
        }}
      />

      <div className="absolute inset-0 z-0 opacity-5" aria-hidden="true">
        <div
          className="absolute top-1/4 left-1/4 w-48 h-48 rounded-full border-2 border-[#d4a76a] blur-xl"
          style={{ background: "radial-gradient(circle, #ca8e24 0%, transparent 70%)", transform: "rotate(15deg)" }}
        />
        <div
          className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full border-2 border-[#d4a76a] blur-xl"
          style={{ background: "radial-gradient(circle, #d4a76a 0%, transparent 70%)", transform: "rotate(-10deg)" }}
        />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <Reveal className="mb-12 text-center lg:text-left max-w-3xl mx-auto lg:mx-0" amount={0.3}>
          <h2 className="text-4xl font-bold bg-gradient-to-r from-[#d4a76a] via-[#ca8e24] to-[#d4a76a] bg-clip-text text-transparent mb-2">
            Get in Touch
          </h2>
          <p className="text-gray-300 text-lg">
            Have a question about our menu or reservations? We&apos;d love to hear
            from you!
          </p>
        </Reveal>

        <Reveal
          className="mb-12 max-w-4xl mx-auto rounded-3xl overflow-hidden shadow-2xl border border-[#d4a76a]/20"
          variant="zoomIn"
          amount={0.1}
        >
          <motion.iframe
            className="w-full h-64 md:h-96"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3885.5290633073746!2d80.1532915402157!3d13.128993087254305!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a5263ce30c1aded%3A0xb73ad5e084920af!2sThe%20SkyView%20Rooftop%20Multicuisine%20Restaurant!5e0!3m2!1sen!2sin!4v1748901270309!5m2!1sen!2sin"
            allowFullScreen
            loading="lazy"
            title="Restaurant Location"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          />
        </Reveal>

        <Reveal
          className="max-w-4xl mx-auto bg-white/5 backdrop-blur-xl rounded-3xl p-8 md:p-10 border border-[#d4a76a]/20 shadow-xl"
          delay={0.1}
          amount={0.1}
        >
          <form
            onSubmit={handleSubmit}
            onInvalidCapture={(event) =>
              setValidationMessage((event.target as HTMLInputElement).validationMessage)
            }
            className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8"
          >
            <input type="text" name="name" placeholder="Your Name" aria-label="Your name" value={formData.name} onChange={handleChange} required className={fieldClass} />
            <input type="email" name="email" placeholder="Your Email" aria-label="Your email" value={formData.email} onChange={handleChange} required className={fieldClass} />
            <input type="text" name="subject" placeholder="Subject" aria-label="Subject" value={formData.subject} onChange={handleChange} required className={`${fieldClass} md:col-span-2`} />
            <textarea name="message" placeholder="Your message (e.g., reservation request, special dietary needs)" aria-label="Your message" rows={4} value={formData.message} onChange={handleChange} required className={`${fieldClass} md:col-span-2 rounded-3xl resize-none min-h-[120px]`} />

            <div aria-live="polite" className="md:col-span-2 text-center min-h-[24px] text-sm md:text-base">
              <AnimatePresence mode="wait" initial={false}>
                {validationMessage ? (
                  <motion.span key="validation" variants={popoverVariants} initial="hidden" animate="visible" exit="exit" className="inline-flex items-center gap-2 text-amber-300">
                    <AlertCircle className="h-4 w-4" /> {validationMessage}
                  </motion.span>
                ) : isSubmitting ? (
                  <motion.span key="sending" variants={popoverVariants} initial="hidden" animate="visible" exit="exit" className="text-[#d4a76a]">
                    Preparing your message...
                  </motion.span>
                ) : isSent ? (
                  <motion.span key="sent" variants={popoverVariants} initial="hidden" animate="visible" exit="exit" className="inline-flex items-center gap-2 text-[#ca8e24]">
                    <CheckCircle2 className="h-4 w-4" /> Your message has been sent! We&apos;ll respond within 24 hours.
                  </motion.span>
                ) : errorMsg ? (
                  <motion.span key="error" variants={popoverVariants} initial="hidden" animate="visible" exit="exit" className="inline-flex items-center gap-2 text-rose-400">
                    <AlertCircle className="h-4 w-4" /> {errorMsg}
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </div>

            <MotionButton
              type="submit"
              disabled={isSubmitting}
              className="md:col-span-2 w-full py-4 rounded-full font-semibold border-2 border-amber-500 text-amber-500 bg-transparent hover:text-white hover:bg-gradient-to-r hover:from-amber-400 hover:via-yellow-500 hover:to-amber-600 shadow-md hover:shadow-xl hover:shadow-amber-500/20 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              {isSubmitting ? "Sending..." : "Send Message"}
            </MotionButton>
          </form>
        </Reveal>
      </div>
    </section>
  );
};

export default ContactSection;
