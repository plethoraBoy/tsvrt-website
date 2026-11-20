"use client";

import { motion } from "motion/react";
import { Stagger } from "./motion/Reveal";
import { cardHover, fadeUp } from "@/lib/motion";

const featuresData = [
  {
    space: "Grand Ballroom",
    capacity: "100 guests",
    features: "Stage, Dance Floor, LED Lighting",
    size: "2000 sq.ft.",
  },
  {
    space: "Executive Boardroom",
    capacity: "40 guests",
    features: "4K Projector, Conference System",
    size: "800 sq.ft.",
  },
  {
    space: "Garden Terrace",
    capacity: "150 guests",
    features: "Open-air, City Views, Fireplace",
    size: "1500 sq.ft.",
  },
];

const BanquetFeatures = () => {
  return (
    <Stagger className="overflow-hidden" stagger={0.1}>
      {/* Desktop / tablet: table */}
      <div className="hidden md:block">
        <div className="rounded-3xl overflow-hidden">
          <table className="w-full text-white">
            <thead>
              <tr className="bg-[#d4a76a]/20 backdrop-blur-sm">
                <th className="py-4 px-6 text-left font-bold text-base rounded-tl-3xl">
                  Space
                </th>
                <th className="py-4 px-6 text-left font-bold text-base">
                  Capacity
                </th>
                <th className="py-4 px-6 text-left font-bold text-base">
                  Size
                </th>
                <th className="py-4 px-6 text-left font-bold text-base rounded-tr-3xl">
                  Features
                </th>
              </tr>
            </thead>
            <tbody>
              {featuresData.map((item) => (
                <motion.tr
                  key={item.space}
                  variants={fadeUp}
                  whileHover={{ backgroundColor: "rgba(212, 167, 106, 0.1)" }}
                  transition={{ duration: 0.2 }}
                  className="backdrop-blur-sm"
                >
                  <td className="py-4 px-6 font-medium text-base">
                    <span className="flex items-center">
                      <span className="w-3 h-3 rounded-full bg-[#d4a76a] mr-3" />
                      {item.space}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-base">{item.capacity}</td>
                  <td className="py-4 px-6 text-base">{item.size}</td>
                  <td className="py-4 px-6 text-base">{item.features}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>

          <div className="p-4 bg-[#d4a76a]/10 backdrop-blur-sm text-white/80 text-sm">
            All spaces include premium sound systems, dedicated event staff, and
            customizable lighting
          </div>
        </div>
      </div>

      {/* Mobile: cards */}
      <div className="md:hidden space-y-4">
        {featuresData.map((item) => (
          <motion.div
            key={item.space}
            variants={fadeUp}
            whileHover={cardHover}
            className="bg-white/5 backdrop-blur-sm rounded-3xl overflow-hidden"
          >
            <div className="p-4">
              <div className="flex items-center mb-3">
                <span className="w-3 h-3 rounded-full bg-[#d4a76a] mr-3" />
                <h3 className="text-lg font-medium text-white">{item.space}</h3>
              </div>

              <div className="space-y-2 pl-6">
                <div className="flex justify-between">
                  <span className="text-white/70">Capacity:</span>
                  <span className="text-white font-medium">{item.capacity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/70">Size:</span>
                  <span className="text-white font-medium">{item.size}</span>
                </div>
                <div>
                  <span className="text-white/70">Features:</span>
                  <p className="text-white mt-1">{item.features}</p>
                </div>
              </div>
            </div>
          </motion.div>
        ))}

        <div className="p-3 rounded-3xl bg-[#d4a76a]/10 backdrop-blur-sm text-white/80 text-xs">
          All spaces include premium sound systems, dedicated event staff, and
          customizable lighting
        </div>
      </div>
    </Stagger>
  );
};

export default BanquetFeatures;
