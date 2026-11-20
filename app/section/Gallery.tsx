"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AnimatePresence,
  motion,
  type PanInfo,
  useReducedMotion,
} from "motion/react";
import { X } from "lucide-react";
import { Reveal, Stagger } from "../components/motion/Reveal";
import { fadeUp, modalVariants, overlayVariants, springs } from "@/lib/motion";

const galleryItems = [
  { src: "/assets/img/gallerysection/rootop.jpg", alt: "Rooftop seating at sunset" },
  { src: "/assets/img/gallerysection/rootop2.jpg", alt: "The SkyView Rooftop dining area" },
  { src: "/assets/img/gallerysection/rootop3.jpg", alt: "Rooftop views of the city" },
  { src: "/assets/img/gallerysection/rootop5.jpg", alt: "Evening ambience at SkyView" },
];

const GallerySection = () => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const isOpen = activeIndex !== null;
  const zoomedImage = isOpen ? galleryItems[activeIndex] : null;

  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") {
        setActiveIndex((index) =>
          index === null ? null : (index + 1) % galleryItems.length,
        );
      }
      if (event.key === "ArrowLeft") {
        setActiveIndex((index) =>
          index === null
            ? null
            : (index - 1 + galleryItems.length) % galleryItems.length,
        );
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [isOpen]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) < 80 && Math.abs(info.velocity.x) < 400) return;
    setActiveIndex((index) => {
      if (index === null) return null;
      const direction = info.offset.x < 0 ? 1 : -1;
      return (index + direction + galleryItems.length) % galleryItems.length;
    });
  };

  return (
    <section id="gallery-us" className="bg-neutral-950 py-12 lg:py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal className="Secondary-Font mb-6" amount={0.3}>
          <h2 className="text-3xl font-bold sm:text-4xl lg:text-5xl">Gallery</h2>
          <div className="text-base sm:text-lg lg:text-xl">
            A glimpse of our restaurant and its views
          </div>
        </Reveal>

        <Stagger
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          stagger={0.08}
        >
          {galleryItems.map((item, index) => (
            <motion.div key={item.src} variants={fadeUp}>
              <motion.button
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Enlarge photo: ${item.alt}`}
                className="group relative block w-full overflow-hidden rounded-3xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                whileHover={{ y: -6 }}
                whileTap={{ scale: 0.98 }}
                transition={springs.soft}
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  width={600}
                  height={450}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="h-auto w-full rounded-3xl object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </motion.button>
            </motion.div>
          ))}
        </Stagger>
      </div>

      <AnimatePresence>
        {zoomedImage && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Enlarged gallery photo"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={() => setActiveIndex(null)}
          >
            <motion.button
              ref={closeButtonRef}
              type="button"
              aria-label="Close photo"
              onClick={() => setActiveIndex(null)}
              whileHover={{ rotate: 90, scale: 1.1 }}
              whileTap={{ scale: 0.92 }}
              transition={springs.snappy}
              className="absolute right-5 top-5 z-10 rounded-full border border-white/20 bg-black/60 p-3 text-white hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <X className="h-5 w-5" />
            </motion.button>

            <motion.div
              key={zoomedImage.src}
              className="relative w-full max-w-4xl touch-pan-y"
              variants={modalVariants}
              initial={reduceMotion ? false : "hidden"}
              animate="visible"
              exit="exit"
              drag={reduceMotion ? false : "x"}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={handleDragEnd}
              onClick={(event) => event.stopPropagation()}
            >
              <Image
                src={zoomedImage.src}
                alt={zoomedImage.alt}
                width={1200}
                height={900}
                sizes="(max-width: 1024px) 100vw, 900px"
                className="h-auto w-full rounded-3xl"
                priority
              />
              <p className="mt-4 text-center text-sm text-white/60">
                Swipe or use ← / → to browse · Esc to close
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default GallerySection;
