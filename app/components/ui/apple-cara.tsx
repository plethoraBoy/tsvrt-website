"use client";
import React, {
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
  useCallback,
} from "react";
import {
  IconArrowNarrowLeft,
  IconArrowNarrowRight,
  IconX,
} from "@tabler/icons-react";
import { cn } from "@/utils/utils";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import Image, { ImageProps } from "next/image";
import { useOutsideClick } from "@/utils/hooks/use-outside-click";
import { useSwipeable } from "react-swipeable";
import { modalVariants, overlayVariants, springs } from "@/lib/motion";

interface CarouselProps {
  items: JSX.Element[];
  initialScroll?: number;
}

type Card = {
  src: string;
  title: string;
  category: string;
  content: React.ReactNode;
};

export const CarouselContext = createContext<{
  onCardClose: (index: number) => void;
  currentIndex: number;
}>({
  onCardClose: () => {},
  currentIndex: 0,
});

export const Carousel = ({ items, initialScroll = 0 }: CarouselProps) => {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  const { scrollXProgress } = useScroll({ container: carouselRef });
  const progress = useSpring(scrollXProgress, {
    stiffness: 140,
    damping: 28,
    restDelta: 0.001,
  });

  const handlers = useSwipeable({
    onSwipedLeft: () => {
      if (canScrollRight) scrollRight();
    },
    onSwipedRight: () => {
      if (canScrollLeft) scrollLeft();
    },
    trackMouse: true,
  });

  useEffect(() => {
    if (carouselRef.current) {
      carouselRef.current.scrollLeft = initialScroll;
      checkScrollability();
    }
  }, [initialScroll]);

  const checkScrollability = () => {
    if (carouselRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
      setCanScrollLeft(scrollLeft > 4);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4);
    }
  };

  const scrollBy = (direction: -1 | 1) => {
    carouselRef.current?.scrollBy({
      left: direction * (typeof window !== "undefined" && window.innerWidth < 768 ? 240 : 320),
      behavior: "smooth",
    });
  };

  const scrollLeft = () => scrollBy(-1);
  const scrollRight = () => scrollBy(1);

  const handleCardClose = (index: number) => {
    const cardWidth = typeof window !== "undefined" && window.innerWidth < 768 ? 230 : 384;
    const gap = typeof window !== "undefined" && window.innerWidth < 768 ? 4 : 8;
    carouselRef.current?.scrollTo({
      left: (cardWidth + gap) * index,
      behavior: "smooth",
    });
    setCurrentIndex(index);
  };

  return (
    <CarouselContext.Provider value={{ onCardClose: handleCardClose, currentIndex }}>
      <div className="relative w-full" {...handlers}>
        <div
          className="flex w-full overflow-x-scroll overscroll-x-auto scroll-smooth py-10 [scrollbar-width:none] md:py-14 [&::-webkit-scrollbar]:hidden"
          ref={carouselRef}
          onScroll={checkScrollability}
        >
          <div className="mx-auto flex max-w-7xl flex-row justify-start gap-4 pl-4">
            {items.map((item, index) => (
              <motion.div
                key={`card-${index}`}
                className="rounded-3xl last:pr-[5%] md:last:pr-[33%]"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ ...springs.soft, delay: Math.min(index * 0.08, 0.4) }}
              >
                {item}
              </motion.div>
            ))}
          </div>
        </div>

        <div className="mx-auto mt-2 flex max-w-7xl items-center justify-between px-6">
          <div className="h-1 w-32 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full origin-left rounded-full bg-amber-400"
              style={{ scaleX: progress }}
            />
          </div>
          <div className="flex gap-2">
            <motion.button
              type="button"
              aria-label="Scroll to previous event"
              className="relative z-40 flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/90 text-white disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              onClick={scrollLeft}
              disabled={!canScrollLeft}
              whileHover={{ scale: 1.08, x: -2 }}
              whileTap={{ scale: 0.92 }}
            >
              <IconArrowNarrowLeft className="h-6 w-6" />
            </motion.button>
            <motion.button
              type="button"
              aria-label="Scroll to next event"
              className="relative z-40 flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/90 text-white disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              onClick={scrollRight}
              disabled={!canScrollRight}
              whileHover={{ scale: 1.08, x: 2 }}
              whileTap={{ scale: 0.92 }}
            >
              <IconArrowNarrowRight className="h-6 w-6" />
            </motion.button>
          </div>
        </div>
      </div>
    </CarouselContext.Provider>
  );
};

export const Card = ({
  card,
  index,
  layout = true,
}: {
  card: Card;
  index: number;
  layout?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const { onCardClose } = useContext(CarouselContext);

  const handleClose = useCallback(() => {
    setOpen(false);
    onCardClose(index);
  }, [onCardClose, index]);

  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open, handleClose]);

  useOutsideClick(containerRef, () => handleClose());

  return (
    <>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              variants={overlayVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/80 backdrop-blur-lg"
              onClick={handleClose}
            />
            <motion.div
              ref={containerRef}
              layoutId={layout ? `card-${card.title}` : undefined}
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="relative z-[60] mx-auto h-fit max-w-4xl rounded-3xl bg-white p-4 font-sans dark:bg-neutral-900"
            >
              <motion.button
                ref={closeButtonRef}
                type="button"
                aria-label="Close event details"
                onClick={handleClose}
                whileHover={{ rotate: 90, scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900 dark:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                <IconX className="h-6 w-6 text-neutral-100 dark:text-neutral-900" />
              </motion.button>

              <div className="mt-2 max-h-[70vh] overflow-y-auto p-4">
                <motion.p
                  layoutId={layout ? `category-${card.category}` : undefined}
                  className="text-base font-medium text-black dark:text-white"
                >
                  {card.category}
                </motion.p>
                <motion.p
                  layoutId={layout ? `title-${card.title}` : undefined}
                  className="mt-4 text-2xl font-semibold text-neutral-700 md:text-3xl dark:text-white"
                >
                  {card.title}
                </motion.p>
                <div className="py-4">{card.content}</div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label={`View details: ${card.title}`}
        layoutId={layout ? `card-${card.title}` : undefined}
        onClick={() => setOpen(true)}
        className="relative z-10 flex h-64 w-48 flex-col items-start justify-start overflow-hidden rounded-3xl bg-gray-100 md:h-80 md:w-64 dark:bg-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        whileHover={{ scale: 1.03, y: -6 }}
        whileTap={{ scale: 0.97 }}
        transition={springs.soft}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-full bg-gradient-to-b from-black/50 via-transparent to-transparent" />
        <div className="relative z-40 p-6">
          <motion.p
            layoutId={layout ? `category-${card.category}` : undefined}
            className="text-left font-sans text-sm font-medium text-white md:text-base"
          >
            {card.category}
          </motion.p>
          <motion.p
            layoutId={layout ? `title-${card.title}` : undefined}
            className="mt-2 max-w-xs text-left font-sans text-lg font-semibold [text-wrap:balance] text-white md:text-xl"
          >
            {card.title}
          </motion.p>
        </div>
        <BlurImage src={card.src} alt={card.title} fill className="absolute inset-0 z-10 object-cover" />
      </motion.button>
    </>
  );
};

export const BlurImage = ({
  height,
  width,
  src,
  className,
  alt,
  ...rest
}: ImageProps) => {
  const [isLoading, setLoading] = useState(true);
  const [isInView, setIsInView] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const currentRef = imgRef.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { root: null, rootMargin: "50px", threshold: 0.1 },
    );

    if (currentRef) observer.observe(currentRef);
    return () => observer.disconnect();
  }, []);

  return (
    <Image
      ref={imgRef}
      className={cn("h-full w-full duration-500", isLoading ? "blur-sm" : "blur-0", className)}
      onLoad={() => setLoading(false)}
      src={
        isInView
          ? src
          : "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxIiBoZWlnaHQ9IjEiPjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiMxNzE3MTciLz48L3N2Zz4="
      }
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      alt={alt || "A beautiful view from SkyView"}
      {...rest}
    />
  );
};
