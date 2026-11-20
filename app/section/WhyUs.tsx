"use client";
import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { IoLeafOutline } from "react-icons/io5";
import { SlMusicTone } from "react-icons/sl";
import { FaRegFaceSmileBeam } from "react-icons/fa6";
import { GiCoffeeCup } from "react-icons/gi";
import { Reveal, Stagger } from "../components/motion/Reveal";
import { cardHover, eases, fadeUp, iconHover, springs } from "@/lib/motion";

const features = [
  {
    no: "01",
    title: "Fresh Ingredients",
    description:
      "Savor dishes made with farm-fresh produce and premium ingredients sourced daily for exceptional quality.",
    icon: GiCoffeeCup,
    gradient: "from-amber-500/20 to-yellow-600/10",
    hoverGradient: "from-amber-400 to-yellow-500",
    iconColor: "text-amber-400",
    accentColor: "rgba(251, 191, 36, 0.2)",
  },
  {
    no: "02",
    title: "Healthy Choices",
    description:
      "Nutritious options crafted with wholesome ingredients for balanced dining experiences that nourish your body.",
    icon: IoLeafOutline,
    gradient: "from-emerald-500/20 to-green-600/10",
    hoverGradient: "from-emerald-400 to-green-500",
    iconColor: "text-emerald-400",
    accentColor: "rgba(52, 211, 153, 0.2)",
  },
  {
    no: "03",
    title: "Live Entertainment",
    description:
      "Vibrant evenings with live music performances creating an energetic, memorable atmosphere for all guests.",
    icon: SlMusicTone,
    gradient: "from-rose-500/20 to-pink-600/10",
    hoverGradient: "from-rose-400 to-pink-500",
    iconColor: "text-rose-400",
    accentColor: "rgba(251, 113, 133, 0.2)",
  },
  {
    no: "04",
    title: "Friendly Atmosphere",
    description:
      "Warm hospitality in an inviting space where every guest feels welcomed, valued, and truly special.",
    icon: FaRegFaceSmileBeam,
    gradient: "from-purple-500/20 to-violet-600/10",
    hoverGradient: "from-purple-400 to-violet-500",
    iconColor: "text-purple-400",
    accentColor: "rgba(168, 85, 247, 0.2)",
  },
];

const WhyUsSection: React.FC = () => {
  const reduceMotion = useReducedMotion();
  const float = (y: number, x: number, delay: number, duration: number) =>
    reduceMotion
      ? {}
      : {
          animate: { y: [0, -y, 0], x: [0, x, 0] },
          transition: { duration, delay, repeat: Infinity, ease: "easeInOut" as const },
        };

  return (
    <section
      id="why-us"
      className="py-20 lg:py-32 relative overflow-hidden min-h-screen flex items-center"
      style={{
        background: `
          radial-gradient(circle at 20% 20%, rgba(59, 130, 246, 0.03) 0%, transparent 40%),
          radial-gradient(circle at 80% 80%, rgba(168, 85, 247, 0.03) 0%, transparent 40%),
          radial-gradient(circle at 40% 60%, rgba(34, 197, 94, 0.02) 0%, transparent 50%),
          linear-gradient(135deg, #0a0a0a 0%, #111827 50%, #0f0f23 100%)
        `,
      }}
    >
      <div className="absolute inset-0 z-0" aria-hidden="true">
        <motion.div
          className="floating-element-1 absolute top-20 left-10 w-24 h-24 rounded-full opacity-20"
          style={{
            background: `
              radial-gradient(circle at 30% 30%, rgba(251, 191, 36, 0.4) 0%, rgba(251, 191, 36, 0.1) 70%, transparent 100%),
              rgba(255, 255, 255, 0.02)
            `,
            backdropFilter: "blur(20px)",
          }}
          {...float(30, 20, 0, 8)}
        />
        <motion.div
          className="floating-element-2 absolute bottom-32 right-16 w-32 h-32 rounded-full opacity-15"
          style={{
            background: `
              radial-gradient(circle at 30% 30%, rgba(168, 85, 247, 0.3) 0%, rgba(168, 85, 247, 0.05) 70%, transparent 100%),
              rgba(255, 255, 255, 0.02)
            `,
            backdropFilter: "blur(24px)",
          }}
          {...float(40, -15, 2, 10)}
        />
        <motion.div
          className="coffee-stain absolute bottom-0 left-0 w-80 h-80 rounded-full blur-3xl opacity-10"
          style={{
            background: "conic-gradient(from 0deg, #d4a76a, #ca8e24, #d4a76a)",
          }}
          animate={reduceMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        />
        <div
          className="absolute top-0 right-0 w-96 h-96 rounded-full blur-3xl opacity-8 rotate-[-25deg]"
          style={{ background: "conic-gradient(from 180deg, #d4a76a, #ca8e24, #d4a76a)" }}
        />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `
              radial-gradient(circle at 25% 25%, rgba(251, 191, 36, 0.05) 0%, transparent 25%),
              radial-gradient(circle at 75% 75%, rgba(168, 85, 247, 0.03) 0%, transparent 25%),
              url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.02'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2v-4h4v-2h-4z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")
            `,
            backgroundSize: "400px 400px, 300px 300px, 120px 120px",
          }}
        />
      </div>

      <div className="container mx-auto px-6 lg:px-8 relative z-10">
        <Reveal className="mb-20 text-center" amount={0.25}>
          <div className="inline-block mb-8">
            <div
              className="px-6 py-3 rounded-full border backdrop-blur-2xl"
              style={{
                background: `
                  linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.03) 100%),
                  rgba(251, 191, 36, 0.05)
                `,
                borderColor: "rgba(255, 255, 255, 0.15)",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.1)",
              }}
            >
              <span
                className="text-amber-300 font-semibold text-sm tracking-wider uppercase"
                style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}
              >
                ✨ Our Excellence
              </span>
            </div>
          </div>

          <h2
            className="text-5xl md:text-7xl font-black mb-6 tracking-tight leading-tight"
            style={{
              fontFamily: "var(--font-inter), system-ui, sans-serif",
              background: `
                linear-gradient(135deg,
                  #fbbf24 0%,
                  #f59e0b 25%,
                  #d97706 50%,
                  #92400e 75%,
                  #fbbf24 100%
                )
              `,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              letterSpacing: "-0.02em",
            }}
          >
            Why Choose Us
          </h2>

          <p
            className="text-xl md:text-2xl text-white/80 max-w-4xl mx-auto leading-relaxed"
            style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontWeight: "400" }}
          >
            Experience the perfect blend of exceptional cuisine, warm hospitality,
            and memorable moments that make every visit extraordinary
          </p>
        </Reveal>

        <Stagger
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8 max-w-7xl mx-auto"
          stagger={0.12}
        >
          {features.map((feature) => (
            <motion.div key={feature.no} variants={fadeUp} className="group relative cursor-pointer">
              <motion.div
                className="relative h-full rounded-3xl border backdrop-blur-2xl overflow-hidden"
                style={{
                  background: `
                    linear-gradient(135deg,
                      rgba(255, 255, 255, 0.12) 0%,
                      rgba(255, 255, 255, 0.04) 50%,
                      rgba(255, 255, 255, 0.08) 100%
                    ),
                    rgba(0, 0, 0, 0.2)
                  `,
                  borderColor: "rgba(255, 255, 255, 0.15)",
                  boxShadow: `
                    0 8px 32px rgba(0, 0, 0, 0.3),
                    inset 0 1px 0 rgba(255, 255, 255, 0.2),
                    0 0 0 1px rgba(255, 255, 255, 0.05)
                  `,
                }}
                whileHover={cardHover}
              >
                <motion.div
                  className={`gradient-bg absolute inset-0 bg-gradient-to-br ${feature.gradient}`}
                  initial={false}
                  whileHover={{ opacity: 0.15, scale: 1.1 }}
                  transition={springs.soft}
                  style={{ opacity: 0.05 }}
                />

                <div className="relative p-8 h-full flex flex-col">
                  <motion.div
                    className="number-badge absolute -top-1 -right-1 w-12 h-12 rounded-full flex items-center justify-center font-black text-white text-sm border backdrop-blur-xl z-10"
                    style={{
                      background: `linear-gradient(135deg, ${feature.hoverGradient
                        .replace("from-", "")
                        .replace(" to-", ", ")})`,
                      borderColor: "rgba(255, 255, 255, 0.2)",
                      boxShadow: `0 4px 20px ${feature.accentColor}`,
                      fontFamily: "var(--font-inter), system-ui, sans-serif",
                    }}
                    whileHover={{ scale: 1.15, rotate: 10 }}
                    transition={springs.springy}
                  >
                    {feature.no}
                  </motion.div>

                  <div className="mb-6 flex-shrink-0">
                    <motion.div
                      className={`feature-icon inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-gradient-to-br ${feature.gradient} border backdrop-blur-xl`}
                      style={{
                        borderColor: "rgba(255, 255, 255, 0.1)",
                        boxShadow: `0 4px 16px ${feature.accentColor}`,
                      }}
                      whileHover={iconHover}
                    >
                      <feature.icon className={`w-8 h-8 ${feature.iconColor}`} />
                    </motion.div>
                  </div>

                  <motion.div className="flex-grow" whileHover={{ x: 5 }} transition={springs.soft}>
                    <h3
                      className="feature-title text-2xl font-bold text-white mb-4"
                      style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontWeight: "700" }}
                    >
                      {feature.title}
                    </h3>
                    <p
                      className="feature-description text-white/70 text-base md:text-lg leading-relaxed"
                      style={{
                        fontFamily: "var(--font-inter), system-ui, sans-serif",
                        fontWeight: "400",
                        lineHeight: "1.6",
                      }}
                    >
                      {feature.description}
                    </p>
                  </motion.div>

                  <div
                    className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${feature.hoverGradient
                        .replace("from-", "")
                        .replace(" to-", ", ")}, transparent)`,
                    }}
                  />
                  <div
                    className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${feature.hoverGradient
                        .replace("from-", "")
                        .replace(" to-", ", ")}, transparent)`,
                    }}
                  />
                </div>
              </motion.div>
            </motion.div>
          ))}
        </Stagger>

        <div className="mt-20 flex justify-center">
          <motion.div
            className="h-1.5 w-80 rounded-full origin-center"
            style={{
              background: `
                linear-gradient(90deg,
                  transparent 0%,
                  rgba(251, 191, 36, 0.3) 20%,
                  rgba(251, 191, 36, 0.8) 50%,
                  rgba(251, 191, 36, 0.3) 80%,
                  transparent 100%
                )
              `,
              boxShadow: "0 0 20px rgba(251, 191, 36, 0.3)",
            }}
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={eases.reveal}
          />
        </div>
      </div>
    </section>
  );
};

export default WhyUsSection;
