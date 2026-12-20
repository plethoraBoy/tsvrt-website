"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { chapters as allChapters } from "@/lib/chapters";
import { cn } from "@/utils/utils";

const chapters = allChapters.filter((chapter) => chapter.id !== "footer");

/**
 * A quiet vertical index of the evening, fixed to the outer margin on wide
 * screens. Each entry is a real anchor; the marker follows the section in view.
 */
export function ChapterRail() {
  const [active, setActive] = useState("home");

  useEffect(() => {
    const sections = chapters
      .map((chapter) => document.getElementById(chapter.id))
      .filter((element): element is HTMLElement => element !== null);
    if (!sections.length || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-42% 0px -42% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <nav
      aria-label="Page chapters"
      className="fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 min-[1440px]:block"
    >
      <ol className="flex flex-col">
        {chapters.map((chapter) => {
          const isActive = active === chapter.id;
          return (
            <li key={chapter.id}>
              <a
                href={`#${chapter.id}`}
                aria-current={isActive ? "location" : undefined}
                className="group relative flex h-8 items-center gap-2.5"
              >
                <span
                  className={cn(
                    "w-7 text-right text-[9px] tabular-nums tracking-[0.12em] transition-colors duration-300",
                    isActive ? "text-ink" : "text-muted/60 group-hover:text-ink",
                  )}
                >
                  {chapter.time}
                </span>
                <span className="relative flex h-2 w-2 items-center justify-center">
                  {isActive ? (
                    <motion.span
                      layoutId="chapter-marker"
                      className="h-2 w-2 rounded-full bg-brass"
                      transition={{ type: "spring", stiffness: 320, damping: 30 }}
                    />
                  ) : (
                    <span className="h-1 w-1 rounded-full bg-line/40 transition-colors duration-300 group-hover:bg-brass/70" />
                  )}
                </span>
                <span
                  className="pointer-events-none absolute left-full ml-2 whitespace-nowrap rounded-full bg-canvas px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-ink opacity-0 shadow-sm transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {chapter.label}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
