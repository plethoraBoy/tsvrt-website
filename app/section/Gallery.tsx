"use client";

import Image from "next/image";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import { ArrowLeft, ArrowRight, Expand, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { GsapStagger } from "../components/motion/GsapStagger";
import { SectionHeading } from "../components/ui/SectionHeading";
import { galleryItems } from "@/lib/site";
import { fadeUp, overlayVariants, springs } from "@/lib/motion";
import { cn } from "@/utils/utils";

const aspectClasses = [
  "aspect-[4/5]",
  "aspect-square",
  "aspect-[4/3]",
  "aspect-[3/4]",
  "aspect-[4/3]",
  "aspect-[16/10]",
];

export default function GallerySection() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState(1);
  const reduceMotion = useReducedMotion();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const isOpen = activeIndex !== null;
  const activeItem = activeIndex !== null ? galleryItems[activeIndex] : null;

  const goTo = (index: number, nextDirection: number) => {
    setDirection(nextDirection);
    setActiveIndex((index + galleryItems.length) % galleryItems.length);
  };

  const next = () => {
    if (activeIndex === null) return;
    goTo(activeIndex + 1, 1);
  };

  const previous = () => {
    if (activeIndex === null) return;
    goTo(activeIndex - 1, -1);
  };

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => closeButtonRef.current?.focus(), 50);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") {
        setDirection(1);
        setActiveIndex((current) =>
          current === null ? current : (current + 1) % galleryItems.length,
        );
      }
      if (event.key === "ArrowLeft") {
        setDirection(-1);
        setActiveIndex((current) =>
          current === null
            ? current
            : (current - 1 + galleryItems.length) % galleryItems.length,
        );
      }
      if (event.key === "Tab") {
        const focusable = Array.from(
          document.querySelectorAll<HTMLElement>(
            '[data-lightbox-focus]:not([disabled])',
          ),
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) < 80 && Math.abs(info.velocity.x) < 400) return;
    if (info.offset.x < 0) next();
    else previous();
  };

  return (
    <section
      id="gallery"
      className="relative overflow-hidden bg-canvas2 section-y"
    >
      <div className="container-x">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            index="07"
            label="Gallery"
            title={
              <>
                The rooftop,
                <br />
                after <em className="signature text-brass-ink">dark.</em>
              </>
            }
            description="Sunset, dinner, the city after dark. A few frames from the rooftop."
            className="max-w-2xl"
          />
          <GsapReveal
            delay={0.1}
            className="hidden shrink-0 items-center gap-2 text-[9px] font-medium uppercase tracking-[0.28em] text-muted md:flex"
          >
            <Expand className="h-3 w-3 text-brass-ink" aria-hidden="true" />
            Tap any frame to open
          </GsapReveal>
        </div>

        <GsapStagger
          className="mt-12 columns-2 gap-3 sm:gap-4 lg:columns-3"
          stagger={0.07}
        >
          {galleryItems.map((item, index) => (
            <motion.div
              key={item.src}
              variants={fadeUp}
              className="mb-3 break-inside-avoid sm:mb-4"
            >
              <motion.a
                href={item.src}
                onClick={(event) => {
                  event.preventDefault();
                  setDirection(1);
                  setActiveIndex(index);
                }}
                aria-label={`Open photo: ${item.caption}`}
                aria-haspopup="dialog"
                transition={springs.soft}
                className={cn(
                  "group relative block w-full overflow-hidden bg-surface2 text-left",
                  aspectClasses[index % aspectClasses.length],
                )}
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 33vw"
                  className="photo-grade object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
                <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3 opacity-0 transition-opacity duration-700 group-hover:opacity-100">
                  <span className="signature text-lg leading-tight text-white">
                    {item.caption}
                  </span>
                  <Expand className="h-3.5 w-3.5 shrink-0 text-white/80" aria-hidden="true" />
                </div>
              </motion.a>
            </motion.div>
          ))}
        </GsapStagger>
      </div>

      <AnimatePresence>
        {activeItem && activeIndex !== null ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Photo viewer: ${activeItem.caption}`}
            className="fixed inset-0 z-[75] flex flex-col bg-[#080705]"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={() => setActiveIndex(null)}
          >
            <div className="border-b border-white/10 px-5 py-4 text-white sm:px-8">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-baseline gap-4">
                  <span className="signature text-xl leading-none">Gallery</span>
                  <span className="hidden text-[9px] font-medium uppercase tracking-[0.28em] text-white/45 sm:inline">
                    The SkyView Rooftop
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <span
                    className="text-[10px] tabular-nums tracking-[0.2em] text-white/60"
                    aria-live="polite"
                  >
                    {String(activeIndex + 1).padStart(2, "0")} /{" "}
                    {String(galleryItems.length).padStart(2, "0")}
                  </span>
                  <button
                    ref={closeButtonRef}
                    type="button"
                    data-lightbox-focus
                    aria-label="Close photo viewer"
                    onClick={() => setActiveIndex(null)}
                    className="flex h-11 w-11 items-center justify-center border border-white/15 text-white transition-colors hover:border-white/50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-16">
              <button
                type="button"
                data-lightbox-focus
                onClick={(event) => {
                  event.stopPropagation();
                  previous();
                }}
                aria-label="Previous photo"
                className="absolute left-2 z-10 flex h-11 w-11 items-center justify-center border border-white/15 bg-black/40 text-white transition-colors hover:border-white/50 sm:left-6"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeItem.src}
                  className="relative h-[62vh] w-full max-w-5xl touch-pan-y sm:h-[70vh]"
                  initial={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, x: direction * 36 }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  exit={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, x: direction * -36 }
                  }
                  transition={springs.soft}
                  drag={reduceMotion ? false : "x"}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.16}
                  onDragEnd={handleDragEnd}
                  onClick={(event) => event.stopPropagation()}
                >
                  <Image
                    src={activeItem.src}
                    alt={activeItem.alt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 1024px"
                    className="object-contain"
                    priority
                  />
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                data-lightbox-focus
                onClick={(event) => {
                  event.stopPropagation();
                  next();
                }}
                aria-label="Next photo"
                className="absolute right-2 z-10 flex h-11 w-11 items-center justify-center border border-white/15 bg-black/40 text-white transition-colors hover:border-white/50 sm:right-6"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-white/10 px-5 py-4 text-white sm:px-8">
              <p className="min-w-0 truncate signature text-lg text-white/90">
                {activeItem.caption}
              </p>
              <p className="shrink-0 text-[9px] font-medium uppercase tabular-nums tracking-[0.28em] text-white/40">
                SkyView · Chennai
              </p>
            </div>

            <div
              className="no-scrollbar flex justify-center gap-2 overflow-x-auto px-5 pb-5 pt-1"
              onClick={(event) => event.stopPropagation()}
            >
              {galleryItems.map((item, index) => (
                <button
                  key={item.src}
                  type="button"
                  data-lightbox-focus
                  onClick={() => {
                    setDirection(index > activeIndex ? 1 : -1);
                    setActiveIndex(index);
                  }}
                  aria-label={`View ${item.caption}`}
                  aria-current={index === activeIndex}
                  className={cn(
                    "relative h-12 w-16 shrink-0 overflow-hidden border transition-opacity duration-500",
                    index === activeIndex
                      ? "border-brass opacity-100"
                      : "border-transparent opacity-40 hover:opacity-80",
                  )}
                >
                  <Image
                    src={item.src}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
