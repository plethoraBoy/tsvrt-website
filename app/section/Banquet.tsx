// components/BanquetSection.tsx
"use client";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { Reveal, Stagger } from "../components/motion/Reveal";
import { cardHover, fadeUp, springs } from "@/lib/motion";

const eventTypes = [
  { icon: "👶", text: "Baby Showers", color: "from-pink-300/20 to-fuchsia-500/10" },
  { icon: "🏢", text: "Corporate Events", color: "from-blue-400/20 to-indigo-500/10" },
  { icon: "🎂", text: "Birthday Celebrations", color: "from-purple-400/20 to-violet-500/10" },
  { icon: "🎉", text: "All Parties Events", color: "from-green-400/20 to-emerald-500/10" },
];

const BanquetSection = () => {
  const reduceMotion = useReducedMotion();
  const float = (distance: number, delay: number, duration: number) =>
    reduceMotion
      ? {}
      : {
          animate: { y: [0, -distance, 0] },
          transition: { duration, delay, repeat: Infinity, ease: "easeInOut" as const },
        };

  return (
    <section
      id="banquet"
      className="relative min-h-screen py-24 overflow-hidden"
      style={{
        background: `
          radial-gradient(circle at 20% 20%, rgba(212, 167, 106, 0.15) 0%, transparent 50%),
          radial-gradient(circle at 80% 80%, rgba(184, 134, 11, 0.1) 0%, transparent 50%),
          linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 50%, #0f0f0f 100%)
        `,
      }}
    >
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          className="absolute top-20 right-10 w-20 h-20 rounded-full border border-white/20 backdrop-blur-lg"
          style={{
            background: `
              radial-gradient(circle at 30% 30%, rgba(255, 215, 0, 0.3) 0%, rgba(212, 167, 106, 0.1) 70%, transparent 100%),
              rgba(255, 255, 255, 0.05)
            `,
          }}
          {...float(20, 0, 3)}
        />
        <motion.div
          className="absolute bottom-40 left-12 w-16 h-16 rounded-full border border-white/15 backdrop-blur-lg"
          style={{
            background: `
              radial-gradient(circle at 30% 30%, rgba(255, 193, 7, 0.25) 0%, rgba(184, 134, 11, 0.1) 70%, transparent 100%),
              rgba(255, 255, 255, 0.03)
            `,
          }}
          {...float(15, 1, 4)}
        />
        <motion.div
          className="absolute top-1/3 left-8 w-8 h-8 border border-amber-400/30 backdrop-blur-sm rotate-45"
          style={{ background: "rgba(212, 167, 106, 0.05)" }}
          animate={reduceMotion ? undefined : { rotate: [45, 405] }}
          transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute bottom-1/4 right-16 w-12 h-12 border border-yellow-500/20 backdrop-blur-sm rotate-45"
          style={{ background: "rgba(255, 215, 0, 0.03)" }}
          animate={reduceMotion ? undefined : { rotate: [45, -315] }}
          transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
        />
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-transparent via-amber-500/5 to-transparent" />
          <div className="absolute bottom-0 right-0 w-full h-full bg-gradient-to-tl from-transparent via-yellow-600/3 to-transparent" />
        </div>
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <Reveal className="text-center mb-20" amount={0.3}>
          <div className="inline-block mb-6">
            <div
              className="px-6 py-3 rounded-full border backdrop-blur-xl shadow-xl"
              style={{
                background: `
                  linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%),
                  rgba(212, 167, 106, 0.1)
                `,
                borderColor: "rgba(255, 255, 255, 0.2)",
              }}
            >
              <span className="text-amber-300 font-semibold text-sm tracking-wider uppercase">
                SKYCLUSIVE
              </span>
            </div>
          </div>

          <h2 className="text-5xl md:text-7xl font-black text-white mb-6 tracking-tight">
            <span
              className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent"
              style={{
                fontFamily: "var(--font-inter), system-ui, sans-serif",
                fontWeight: "900",
                letterSpacing: "-0.02em",
              }}
            >
              Premium Event
            </span>
            <br />
            <span className="text-white/90">Spaces</span>
          </h2>

          <div className="flex justify-center">
            <div className="h-1.5 w-32 bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 rounded-full shadow-lg" />
          </div>
        </Reveal>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-20 items-center max-w-7xl mx-auto">
          <Reveal variant="slideFromLeft" className="relative" amount={0.15}>
            <div
              className="absolute -top-8 -left-8 w-32 h-32 rounded-3xl border backdrop-blur-xl"
              style={{
                background: `
                  linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.02) 100%),
                  rgba(212, 167, 106, 0.05)
                `,
                borderColor: "rgba(255, 255, 255, 0.1)",
              }}
            />
            <div
              className="absolute -bottom-8 -right-8 w-28 h-28 rounded-3xl border backdrop-blur-xl"
              style={{
                background: `
                  linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 100%),
                  rgba(184, 134, 11, 0.08)
                `,
                borderColor: "rgba(255, 255, 255, 0.15)",
              }}
            />

            <motion.div
              className="image-container relative aspect-square overflow-hidden rounded-3xl shadow-2xl border backdrop-blur-sm"
              style={{
                borderColor: "rgba(255, 255, 255, 0.2)",
                boxShadow: `
                  0 25px 50px -12px rgba(0, 0, 0, 0.5),
                  0 0 0 1px rgba(255, 255, 255, 0.1),
                  inset 0 1px 0 rgba(255, 255, 255, 0.1)
                `,
              }}
              whileHover={{ scale: 1.04 }}
              transition={springs.soft}
            >
              <Image
                src="/assets/img/banquet/Banhall.jpg"
                alt="SkyView Banquet Hall"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `
                    linear-gradient(to bottom,
                      rgba(0, 0, 0, 0.1) 0%,
                      rgba(0, 0, 0, 0.3) 60%,
                      rgba(0, 0, 0, 0.8) 100%
                    )
                  `,
                }}
              />
              <div className="absolute bottom-0 left-0 right-0 p-8">
                <h3
                  className="text-2xl font-bold text-white mb-2"
                  style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontWeight: "700" }}
                >
                  Grand Ballroom Preview
                </h3>
                <p className="text-white/80 text-sm">Elegant • Spacious • Unforgettable</p>
              </div>
            </motion.div>

            <motion.div
              className="absolute -top-6 -right-6 px-6 py-3 rounded-full font-bold shadow-2xl border text-white z-20"
              style={{
                background: `
                  linear-gradient(135deg, rgba(255, 215, 0, 0.9) 0%, rgba(255, 193, 7, 0.8) 100%),
                  rgba(212, 167, 106, 0.1)
                `,
                borderColor: "rgba(255, 255, 255, 0.3)",
                backdropFilter: "blur(16px)",
                boxShadow: "0 8px 32px rgba(255, 215, 0, 0.3)",
              }}
              whileHover={{ rotate: -8, scale: 1.08 }}
              transition={springs.springy}
            >
              ✨ New
            </motion.div>
          </Reveal>

          <Reveal variant="slideFromRight" className="relative" delay={0.1} amount={0.15}>
            <div className="relative rounded-3xl overflow-hidden">
              <div className="absolute inset-0 z-0">
                <Image
                  src="/assets/img/banquet/bqbg.jpg"
                  alt="Banquet Hall Background"
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `
                      linear-gradient(135deg,
                        rgba(0, 0, 0, 0.8) 0%,
                        rgba(0, 0, 0, 0.6) 50%,
                        rgba(0, 0, 0, 0.9) 100%
                      )
                    `,
                    backdropFilter: "blur(8px)",
                  }}
                />
              </div>

              <div
                className="relative border rounded-3xl p-10 shadow-2xl z-20"
                style={{
                  background: `
                    linear-gradient(135deg,
                      rgba(255, 255, 255, 0.15) 0%,
                      rgba(255, 255, 255, 0.05) 50%,
                      rgba(255, 255, 255, 0.1) 100%
                    ),
                    rgba(0, 0, 0, 0.2)
                  `,
                  borderColor: "rgba(255, 255, 255, 0.2)",
                  backdropFilter: "blur(24px)",
                  boxShadow: `
                    0 8px 32px rgba(0, 0, 0, 0.3),
                    inset 0 1px 0 rgba(255, 255, 255, 0.2),
                    0 0 0 1px rgba(255, 255, 255, 0.1)
                  `,
                }}
              >
                <h2
                  className="text-4xl md:text-5xl font-black text-white mb-8 leading-tight"
                  style={{
                    fontFamily: "var(--font-inter), system-ui, sans-serif",
                    letterSpacing: "-0.01em",
                  }}
                >
                  The{" "}
                  <span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
                    SkyView
                  </span>
                  <br />
                  <span className="text-white/90">Banquet Hall</span>
                </h2>

                <p
                  className="text-white/90 mb-10 text-lg leading-relaxed"
                  style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontWeight: "400" }}
                >
                  Elevate your special events in our luxurious new banquet space.
                  Featuring panoramic city views, premium amenities, and customizable
                  event packages designed for unforgettable celebrations.
                </p>

                <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4" stagger={0.08}>
                  {eventTypes.map((item) => (
                    <motion.div
                      key={item.text}
                      variants={fadeUp}
                      whileHover={cardHover}
                      className={`group rounded-3xl p-4 border backdrop-blur-xl cursor-pointer bg-gradient-to-br ${item.color}`}
                      style={{
                        borderColor: "rgba(255, 255, 255, 0.15)",
                        boxShadow: "0 4px 16px rgba(0, 0, 0, 0.1)",
                      }}
                    >
                      <div className="flex items-center gap-4">
                        <motion.span
                          className="text-3xl"
                          whileHover={{ scale: 1.2, rotate: 8 }}
                          transition={springs.springy}
                        >
                          {item.icon}
                        </motion.span>
                        <span
                          className="text-white/95 font-medium"
                          style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}
                        >
                          {item.text}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </Stagger>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default BanquetSection;
