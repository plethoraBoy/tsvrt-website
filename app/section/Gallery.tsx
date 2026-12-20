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
import { AnimeBackdrop } from "../components/anime/AnimeBackdrop";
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
    <section id="gallery" className="relative overflow-hidden bg-canvas2 section-y">
      <AnimeBackdrop variant="clouds" />
      <div className="container-x relative">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            index="07"
            label="Gallery"
            title={
              <>
                A glimpse of the{" "}
                <em className="signature not-italic text-brass-ink">skyline.</em>
              </>
            }
            description="Sunset, dinner, the city after dark. A few frames from the rooftop."
            className="max-w-2xl"
          />
          <GsapReveal delay={0.1} className="hidden shrink-0 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted md:flex">
            <Expand className="h-3.5 w-3.5 text-brass-ink" aria-hidden="true" />
            Tap any frame to open
          </GsapReveal>
        </div>

        <GsapStagger
          className="mt-10 columns-2 gap-3 sm:gap-4 lg:columns-3"
          stagger={0.07}
        >
          {galleryItems.map((item, index) => (
            <motion.div key={item.src} variants={fadeUp} className="mb-3 break-inside-avoid sm:mb-4">
              <motion.a
                href={item.src}
                onClick={(event) => {
                  event.preventDefault();
                  setDirection(1);
                  setActiveIndex(index);
                }}
                aria-label={`Open photo: ${item.caption}`}
                aria-haspopup="dialog"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.99 }}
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
                  className="photo-grade object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                  <span className="text-xs font-medium text-white">{item.caption}</span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white">
                    <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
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
            className="fixed inset-0 z-[75] flex flex-col bg-black/95"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={() => setActiveIndex(null)}
          >
            <div className="border-b border-white/15 px-4 py-3 text-white sm:px-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.22em]">
                  <span className="text-sunset">Ch. 07</span>
                  <span className="h-px w-8 bg-white/25" aria-hidden="true" />
                  <span className="tabular-nums text-white/70">23:30 · Chennai</span>
                  <span className="hidden text-white/45 sm:inline">Gallery</span>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className="text-xs tabular-nums text-white/75"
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
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/10"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="corner-ticks relative flex min-h-0 flex-1 items-center justify-center px-4 [--tick-color:rgb(255_255_255/0.28)] sm:px-16">
              <button
                type="button"
                data-lightbox-focus
                onClick={(event) => {
                  event.stopPropagation();
                  previous();
                }}
                aria-label="Previous photo"
                className="absolute left-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white transition-colors hover:bg-black/70 sm:left-5"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeItem.src}
                  className="relative h-[62vh] w-full max-w-5xl touch-pan-y sm:h-[70vh]"
                  initial={
                    reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, x: direction * 36 }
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
                className="absolute right-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white transition-colors hover:bg-black/70 sm:right-5"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-white/15 px-4 py-3 text-white sm:px-6">
              <p className="min-w-0 truncate text-sm text-white/85">
                {activeItem.caption}
              </p>
              <p className="shrink-0 text-[10px] font-semibold uppercase tabular-nums tracking-[0.18em] text-white/45">
                Plate {String(activeIndex + 1).padStart(2, "0")} · 23:30
              </p>
            </div>

            <div
              className="no-scrollbar flex justify-center gap-2 overflow-x-auto px-4 py-4"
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
                    "relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-opacity",
                    index === activeIndex
                      ? "border-brass opacity-100"
                      : "border-transparent opacity-50 hover:opacity-90",
                  )}
                >
                  <Image
                    src={item.src}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                  <span className="absolute bottom-0 left-0 bg-black/65 px-1 text-[8px] font-semibold tabular-nums text-white/80">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
