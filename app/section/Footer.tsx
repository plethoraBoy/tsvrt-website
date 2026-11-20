"use client";
import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { FaSquareXTwitter, FaSquareFacebook } from "react-icons/fa6";
import { AiFillInstagram } from "react-icons/ai";
import { IoLogoLinkedin } from "react-icons/io";
import { Reveal, Stagger } from "../components/motion/Reveal";
import { fadeUp, springs } from "@/lib/motion";

const SocialIcon = ({
  icon,
  href,
  label,
  color,
}: {
  icon: React.ReactNode;
  href: string;
  label: string;
  color: string;
}) => (
  <motion.a
    href={href}
    aria-label={label}
    variants={fadeUp}
    whileHover={{ y: -8, scale: 1.14, rotate: 4 }}
    whileTap={{ scale: 0.94 }}
    transition={springs.springy}
    className="text-white/80 hover:text-white transition-colors duration-300 p-4 rounded-3xl backdrop-blur-xl border border-white/15 hover:border-white/40 group relative overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
    style={{
      background: `
        linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.03) 100%),
        ${color}
      `,
      boxShadow: "0 4px 20px rgba(0, 0, 0, 0.15)",
    }}
  >
    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out" />
    {React.cloneElement(icon as React.ReactElement, {
      className: "text-2xl transition-transform duration-500 relative z-10 group-hover:scale-110",
    })}
  </motion.a>
);

const Footer = () => {
  // Stable on the server; updated after hydration.
  const [currentYear, setCurrentYear] = useState(2026);
  useEffect(() => setCurrentYear(new Date().getFullYear()), []);

  const reduceMotion = useReducedMotion();
  const float = (y: number, x: number, delay: number, duration: number) =>
    reduceMotion
      ? {}
      : {
          animate: { y: [0, -y, 0], x: [0, x, 0] },
          transition: { duration, delay, repeat: Infinity, ease: "easeInOut" as const },
        };

  return (
    <footer className="relative py-24 overflow-hidden">
      <div
        className="absolute inset-0 z-0"
        style={{
          background: `
            radial-gradient(circle at 25% 25%, rgba(251, 191, 36, 0.12) 0%, transparent 50%),
            radial-gradient(circle at 75% 75%, rgba(168, 85, 247, 0.08) 0%, transparent 50%),
            radial-gradient(circle at 50% 0%, rgba(34, 197, 94, 0.06) 0%, transparent 50%),
            linear-gradient(135deg, #0a0a0a 0%, #000 30%, #111 70%, #000 100%)
          `,
          backgroundSize: "150% 150%",
        }}
      />

      <div className="absolute inset-0 z-0" aria-hidden="true">
        <motion.div
          className="absolute top-20 left-1/4 w-20 h-20 rounded-full border backdrop-blur-xl"
          style={{
            background: `
              conic-gradient(from 0deg, rgba(251, 191, 36, 0.4), rgba(251, 191, 36, 0.1), rgba(251, 191, 36, 0.4)),
              rgba(255, 255, 255, 0.05)
            `,
            borderColor: "rgba(251, 191, 36, 0.3)",
            boxShadow: "0 8px 32px rgba(251, 191, 36, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2)",
          }}
          {...float(30, 15, 0, 10)}
        />
        <motion.div
          className="absolute bottom-32 right-1/5 w-16 h-16 rounded-full border backdrop-blur-xl"
          style={{
            background: `
              radial-gradient(circle at 20% 20%, rgba(34, 197, 94, 0.5) 0%, rgba(34, 197, 94, 0.1) 60%, transparent 100%),
              rgba(255, 255, 255, 0.03)
            `,
            borderColor: "rgba(34, 197, 94, 0.3)",
            boxShadow: "0 6px 24px rgba(34, 197, 94, 0.25)",
          }}
          {...float(30, -20, 0.7, 13)}
        />
        <motion.div
          className="absolute top-1/2 right-1/6 w-24 h-24 rounded-full border backdrop-blur-xl"
          style={{
            background: `
              linear-gradient(45deg, rgba(251, 113, 133, 0.3) 0%, rgba(251, 113, 133, 0.05) 100%),
              rgba(255, 255, 255, 0.03)
            `,
            borderColor: "rgba(251, 113, 133, 0.3)",
            boxShadow: "0 8px 28px rgba(251, 113, 133, 0.2)",
          }}
          {...float(38, 10, 1.4, 16)}
        />
        <motion.div
          className="absolute top-40 right-1/3 w-12 h-12 rounded-full border backdrop-blur-xl"
          style={{
            background: `
              radial-gradient(circle at 30% 30%, rgba(168, 85, 247, 0.4) 0%, rgba(168, 85, 247, 0.1) 70%, transparent 100%),
              rgba(255, 255, 255, 0.04)
            `,
            borderColor: "rgba(168, 85, 247, 0.3)",
            boxShadow: "0 6px 20px rgba(168, 85, 247, 0.2)",
          }}
          {...float(24, -12, 2.1, 19)}
        />
        <motion.div
          className="absolute bottom-48 left-1/6 w-18 h-18 rounded-full border backdrop-blur-xl"
          style={{
            background: `
              conic-gradient(from 45deg, rgba(59, 130, 246, 0.3), rgba(59, 130, 246, 0.1), rgba(59, 130, 246, 0.3)),
              rgba(255, 255, 255, 0.03)
            `,
            borderColor: "rgba(59, 130, 246, 0.3)",
            boxShadow: "0 6px 24px rgba(59, 130, 246, 0.2)",
          }}
          {...float(28, 18, 2.8, 22)}
        />
        <div className="absolute inset-0 opacity-40">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-transparent via-amber-500/4 to-transparent animate-pulse" />
          <div className="absolute bottom-0 right-0 w-full h-full bg-gradient-to-tl from-transparent via-purple-600/3 to-transparent" />
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full h-full bg-gradient-radial from-transparent via-green-500/2 to-transparent" />
        </div>
      </div>

      <div className="container relative z-10 mx-auto px-6 lg:px-8">
        <Reveal
          variant="zoomIn"
          className="rounded-3xl border backdrop-blur-3xl overflow-hidden shadow-2xl"
          amount={0.1}
          style={{
            background: `
              linear-gradient(135deg,
                rgba(255, 255, 255, 0.15) 0%,
                rgba(255, 255, 255, 0.05) 30%,
                rgba(255, 255, 255, 0.08) 60%,
                rgba(255, 255, 255, 0.12) 100%
              ),
              rgba(0, 0, 0, 0.4)
            `,
            borderColor: "rgba(255, 255, 255, 0.2)",
            boxShadow: `
              0 32px 64px -12px rgba(0, 0, 0, 0.6),
              inset 0 1px 0 rgba(255, 255, 255, 0.3),
              0 0 0 1px rgba(255, 255, 255, 0.08),
              0 8px 32px rgba(251, 191, 36, 0.1)
            `,
          } as React.CSSProperties}
        >
          <div className="p-12 border-b border-white/20">
            <div className="flex flex-col lg:flex-row justify-between items-center gap-10">
              <Reveal className="mb-4 lg:mb-0 text-center lg:text-left">
                <h3
                  className="text-5xl lg:text-6xl font-black mb-6 bg-clip-text text-transparent leading-tight"
                  style={{
                    fontFamily: "var(--font-inter), system-ui, sans-serif",
                    background: `
                      linear-gradient(135deg,
                        #fbbf24 0%,
                        #f59e0b 20%,
                        #d97706 40%,
                        #92400e 60%,
                        #fbbf24 80%,
                        #f59e0b 100%
                      )
                    `,
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    letterSpacing: "-0.02em",
                    textShadow: "0 0 40px rgba(251, 191, 36, 0.3)",
                  }}
                >
                  The SkyView Rooftop Restaurant
                </h3>
                <p
                  className="text-white/90 max-w-xl text-xl leading-relaxed font-light"
                  style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}
                >
                  Where exceptional cuisine meets breathtaking views. Experience
                  fine dining under the stars with unforgettable moments that elevate your senses.
                </p>
              </Reveal>

              <Stagger className="flex space-x-4" stagger={0.08}>
                <SocialIcon
                  icon={<FaSquareXTwitter />}
                  href="#"
                  label="Follow us on Twitter"
                  color="rgba(29, 161, 242, 0.2)"
                />
                <SocialIcon
                  icon={<FaSquareFacebook />}
                  href="#"
                  label="Like us on Facebook"
                  color="rgba(66, 103, 178, 0.2)"
                />
                <SocialIcon
                  icon={<AiFillInstagram />}
                  href="#"
                  label="Follow us on Instagram"
                  color="rgba(225, 48, 108, 0.2)"
                />
                <SocialIcon
                  icon={<IoLogoLinkedin />}
                  href="#"
                  label="Connect on LinkedIn"
                  color="rgba(0, 119, 181, 0.2)"
                />
              </Stagger>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 p-12">
            <Reveal delay={0.05}>
              <h4
                className="text-2xl font-bold mb-8 flex items-center justify-center lg:justify-start"
                style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", color: "#fbbf24" }}
              >
                <span
                  className="mr-4 p-3 rounded-full backdrop-blur-xl border"
                  style={{
                    background: "linear-gradient(135deg, rgba(251, 191, 36, 0.15), rgba(251, 191, 36, 0.05))",
                    borderColor: "rgba(251, 191, 36, 0.3)",
                    boxShadow: "0 4px 16px rgba(251, 191, 36, 0.2)",
                  }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
                Location
              </h4>
              <address
                className="text-white/85 not-italic leading-relaxed text-center lg:text-left p-6 rounded-3xl backdrop-blur-sm border border-white/10"
                style={{
                  fontFamily: "var(--font-inter), system-ui, sans-serif",
                  background: "rgba(255, 255, 255, 0.03)",
                }}
              >
                <span className="block font-semibold text-amber-200 mb-2">Visit Us</span>
                No.22, 3rd Floor, Ambattur Red Hills Rd,
                <br />
                Ambattur, Chennai,
                <br />
                Tamil Nadu 600053
              </address>
            </Reveal>

            <Reveal delay={0.12}>
              <h4
                className="text-2xl font-bold mb-8 flex items-center justify-center lg:justify-start"
                style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", color: "#fbbf24" }}
              >
                <span
                  className="mr-4 p-3 rounded-full backdrop-blur-xl border"
                  style={{
                    background: "linear-gradient(135deg, rgba(251, 191, 36, 0.15), rgba(251, 191, 36, 0.05))",
                    borderColor: "rgba(251, 191, 36, 0.3)",
                    boxShadow: "0 4px 16px rgba(251, 191, 36, 0.2)",
                  }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
                Opening Hours
              </h4>
              <div
                className="text-white/85"
                style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}
              >
                <div
                  className="p-6 rounded-3xl backdrop-blur-sm border border-white/15 text-center lg:text-left"
                  style={{ background: "rgba(255, 255, 255, 0.03)" }}
                >
                  <span className="block text-sm text-white/70 mb-2">Every Day of the Week</span>
                  <span className="font-bold text-2xl text-amber-300 block">
                    6:00 PM - 2:00 AM
                  </span>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.19}>
              <h4
                className="text-2xl font-bold mb-8 flex items-center justify-center lg:justify-start"
                style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", color: "#fbbf24" }}
              >
                <span
                  className="mr-4 p-3 rounded-full backdrop-blur-xl border"
                  style={{
                    background: "linear-gradient(135deg, rgba(251, 191, 36, 0.15), rgba(251, 191, 36, 0.05))",
                    borderColor: "rgba(251, 191, 36, 0.3)",
                    boxShadow: "0 4px 16px rgba(251, 191, 36, 0.2)",
                  }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                    <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                  </svg>
                </span>
                Contact
              </h4>
              <div className="space-y-4">
                <motion.a
                  href="mailto:info@skyviewrestaurant.com"
                  whileHover={{ y: -4, scale: 1.02 }}
                  transition={springs.soft}
                  className="flex items-center text-white/85 hover:text-amber-300 transition-colors duration-300 p-4 rounded-3xl backdrop-blur-sm border border-white/15 hover:border-amber-300/30 group"
                  style={{
                    fontFamily: "var(--font-inter), system-ui, sans-serif",
                    background: "rgba(255, 255, 255, 0.03)",
                  }}
                >
                  <span className="mr-4 p-2 rounded-full bg-amber-500/20 group-hover:bg-amber-500/30 transition-colors duration-300">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </span>
                  <span>
                    <span className="block font-semibold">Email Us</span>
                    <span className="block text-sm opacity-80">info@skyviewrestaurant.com</span>
                  </span>
                </motion.a>
                <motion.a
                  href="tel:+919080226632"
                  whileHover={{ y: -4, scale: 1.02 }}
                  transition={springs.soft}
                  className="flex items-center text-white/85 hover:text-amber-300 transition-colors duration-300 p-4 rounded-3xl backdrop-blur-sm border border-white/15 hover:border-amber-300/30 group"
                  style={{
                    fontFamily: "var(--font-inter), system-ui, sans-serif",
                    background: "rgba(255, 255, 255, 0.03)",
                  }}
                >
                  <span className="mr-4 p-2 rounded-full bg-amber-500/20 group-hover:bg-amber-500/30 transition-colors duration-300">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.11 21 3 14.89 3 7V5z" />
                    </svg>
                  </span>
                  <span>
                    <span className="block font-semibold">Call Us</span>
                    <span className="block text-sm opacity-80">+91 9080 226 632</span>
                  </span>
                </motion.a>
              </div>
            </Reveal>
          </div>

          <div className="px-12 py-10 border-t border-white/20">
            <Reveal className="flex flex-col lg:flex-row justify-between items-center text-center lg:text-left gap-8">
              <div className="flex flex-col lg:flex-row items-center gap-6">
                <p className="text-white/70 text-lg" style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}>
                  &copy; {currentYear} The SkyView Rooftop Multicuisine Restaurant.
                </p>
                <span className="text-white/50">All rights reserved.</span>
              </div>
              <div className="flex flex-wrap justify-center lg:justify-end gap-8">
                {[
                  { label: "Privacy Policy", href: "#privacy" },
                  { label: "Terms of Service", href: "#terms" },
                  { label: "Cookie Policy", href: "#cookies" },
                ].map((link) => (
                  <motion.a
                    key={link.href}
                    href={link.href}
                    whileHover={{ y: -2 }}
                    className="text-white/70 hover:text-amber-300 transition-colors duration-300 font-medium px-4 py-3 rounded-full hover:bg-white/5"
                    style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}
                  >
                    {link.label}
                  </motion.a>
                ))}
              </div>
            </Reveal>
          </div>
        </Reveal>

        <Reveal className="mt-10 text-center">
          <p
            className="text-amber-300 font-bold text-2xl lg:text-3xl mb-2"
            style={{
              fontFamily: "var(--font-inter), system-ui, sans-serif",
              background: "linear-gradient(135deg, #fbbf24, #f59e0b, #d97706, #92400e)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              textShadow: "0 0 30px rgba(251, 191, 36, 0.5)",
              letterSpacing: "-0.01em",
            }}
          >
            Elevating dining experiences above the ordinary
          </p>
          <p className="text-white/60 text-sm mt-2" style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}>
            Creating memories that last a lifetime
          </p>
        </Reveal>

        <Reveal className="mt-8 text-center" delay={0.1}>
          <div
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full backdrop-blur-sm border border-white/10"
            style={{ background: "rgba(255, 255, 255, 0.03)" }}
          >
            <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
            <p className="text-amber-400/90 text-sm font-medium" style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}>
              Crafted with passion by Rocky
            </p>
            <span className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
          </div>
        </Reveal>
      </div>
    </footer>
  );
};

export default Footer;
