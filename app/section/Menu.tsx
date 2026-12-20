"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Search, SearchX, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { ButtonLink } from "../components/ui/ButtonLink";
import { SectionHeading } from "../components/ui/SectionHeading";
import { menuCategories, menuItems, type MenuCategory } from "@/lib/site";
import { requestBooking } from "@/lib/booking";
import { eases, springs } from "@/lib/motion";
import { cn } from "@/utils/utils";

function DietMark({ vegetarian }: { vegetarian: boolean }) {
  return (
    <span
      className={cn(
        "flex h-3.5 w-3.5 shrink-0 items-center justify-center border",
        vegetarian
          ? "border-emerald-700/70 text-emerald-700 dark:border-emerald-300/60 dark:text-emerald-300"
          : "border-rose-800/70 text-rose-800 dark:border-rose-300/60 dark:text-rose-300",
      )}
      title={vegetarian ? "Vegetarian" : "Non-vegetarian"}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      <span className="sr-only">
        {vegetarian ? "Vegetarian" : "Non-vegetarian"}
      </span>
    </span>
  );
}

export default function MenuSection() {
  const [category, setCategory] = useState<MenuCategory>("All");
  const [query, setQuery] = useState("");
  const [activeName, setActiveName] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    map.set("All", menuItems.length);
    menuItems.forEach((item) => {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    });
    return map;
  }, []);

  const filtered = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchesCategory = category === "All" || item.category === category;
      const matchesQuery =
        !needle ||
        `${item.name} ${item.category} ${item.description}`
          .toLowerCase()
          .includes(needle);
      return matchesCategory && matchesQuery;
    });
  }, [category, deferredQuery]);

  // The active plate follows the pointer, but falls back to the first match
  // so the image column is never empty after a filter change.
  const activeItem = filtered.find((item) => item.name === activeName) ?? filtered[0] ?? null;
  const activeIndex = activeItem
    ? filtered.findIndex((item) => item.name === activeItem.name)
    : -1;

  const hasFilters = category !== "All" || query.trim().length > 0;

  const clearFilters = () => {
    setCategory("All");
    setQuery("");
  };

  return (
    <section
      id="menu"
      data-scene="6"
      className="relative overflow-clip bg-canvas2 section-y"
    >
      <div className="container-x">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            index="02"
            label="The menu"
            title={
              <>
                Five kitchens,
                <br />
                one <em className="signature text-brass-ink">skyline.</em>
              </>
            }
            description="A menu built for sharing, grazing and long conversations. Search for a dish, or follow a cuisine."
            className="max-w-2xl"
          />

          <GsapReveal delay={0.1} className="w-full shrink-0 lg:max-w-xs">
            <label className="relative block">
              <span className="sr-only">Search the menu</span>
              <Search
                className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search dishes"
                className="field appearance-none pl-7 pr-9 [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear menu search"
                  className="absolute right-0 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-muted transition-colors hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </label>
          </GsapReveal>
        </div>

        <div
          data-gsap="chips"
          className="no-scrollbar mt-12 flex gap-7 overflow-x-auto border-b border-line/15 sm:gap-9"
          role="group"
          aria-label="Filter menu by cuisine"
        >
          {menuCategories.map((item) => {
            const active = category === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                aria-pressed={active}
                className={cn(
                  "-mb-px flex min-h-[48px] shrink-0 items-baseline gap-2 border-b pb-3 text-[10px] font-medium uppercase tracking-[0.24em] transition-colors duration-300",
                  active
                    ? "border-brass text-ink"
                    : "border-transparent text-muted hover:text-ink",
                )}
              >
                {item}
                <sup className="text-[9px] tabular-nums tracking-normal text-brass-ink">
                  {counts.get(item) ?? 0}
                </sup>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-[10px] font-medium uppercase tracking-[0.22em] text-muted">
          <p aria-live="polite">
            <span className="text-ink">{filtered.length}</span>{" "}
            {filtered.length === 1 ? "dish" : "dishes"}
            {category !== "All" ? ` · ${category}` : ""}
            {query.trim() ? ` · “${query.trim()}”` : ""}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[44px] text-brass-ink transition-colors hover:text-ink"
            >
              Clear filters
            </button>
          ) : (
            <span className="hidden sm:block">Tap a dish to plan your table</span>
          )}
        </div>

        <div className="mt-8 grid gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
          <motion.div layout className="border-t border-line/15">
            <AnimatePresence mode="popLayout" initial={false}>
              {filtered.map((item) => (
                <motion.a
                  layout
                  key={item.name}
                  href="#book"
                  onMouseEnter={() => setActiveName(item.name)}
                  onFocus={() => setActiveName(item.name)}
                  onClick={(event) => {
                    event.preventDefault();
                    requestBooking({
                      message: `I'd like to try the ${item.name}.`,
                    });
                  }}
                  aria-label={`Reserve a table and mention ${item.name}`}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: eases.quick }}
                  transition={springs.soft}
                  className="group grid grid-cols-[1fr_auto] items-baseline gap-x-5 border-b border-line/15 py-5 sm:py-6"
                >
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="display text-[1.45rem] leading-tight text-ink transition-colors duration-500 group-hover:text-brass-ink sm:text-[1.65rem]">
                        {item.name}
                      </span>
                      {item.signature ? (
                        <span className="signature text-sm leading-none text-brass-ink">
                          Signature
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1.5 block max-w-md text-sm font-light leading-relaxed text-muted">
                      {item.description}
                    </span>
                  </span>

                  <span className="flex items-center gap-4 self-center">
                    <span className="hidden text-[9px] font-medium uppercase tracking-[0.24em] text-muted sm:block">
                      {item.category}
                    </span>
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden bg-surface2 lg:hidden">
                      <Image
                        src={item.image}
                        alt=""
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </span>
                    <DietMark vegetarian={item.vegetarian} />
                    <ArrowUpRight
                      className="hidden h-4 w-4 text-brass-ink opacity-0 transition-opacity duration-500 group-hover:opacity-100 sm:block"
                      aria-hidden="true"
                    />
                  </span>
                </motion.a>
              ))}
            </AnimatePresence>
          </motion.div>

          <div className="hidden lg:block">
            <div className="sticky top-28">
              <div className="relative aspect-[4/5] overflow-hidden bg-surface2">
                <AnimatePresence mode="wait">
                  {activeItem ? (
                    <motion.div
                      key={activeItem.name}
                      initial={{ opacity: 0, scale: 1.03 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0"
                    >
                      <Image
                        src={activeItem.image}
                        alt={activeItem.name}
                        fill
                        sizes="(max-width: 1024px) 0px, 42vw"
                        className="photo-grade object-cover"
                      />
                    </motion.div>
                  ) : null}
                </AnimatePresence>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-6 text-white">
                  <p className="signature text-2xl leading-tight sm:text-3xl">
                    {activeItem?.name ?? "The menu"}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[9px] font-medium uppercase tracking-[0.26em] text-white/70">
                    <span>{activeItem?.category ?? "All dishes"}</span>
                    <span className="tabular-nums">
                      {activeItem
                        ? `${String(activeIndex + 1).padStart(2, "0")} / ${String(filtered.length).padStart(2, "0")}`
                        : `00 / ${String(filtered.length).padStart(2, "0")}`}
                    </span>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-[9px] font-medium uppercase tracking-[0.26em] text-muted">
                Hover a dish to bring it to the table
              </p>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {filtered.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={springs.soft}
              className="mt-10 flex flex-col items-center justify-center border border-line/15 px-6 py-20 text-center"
            >
              <SearchX className="h-5 w-5 text-muted" aria-hidden="true" />
              <h3 className="display mt-5 text-2xl text-ink">No dishes found</h3>
              <p className="mt-2 max-w-sm text-sm font-light leading-relaxed text-muted">
                Try a different dish or cuisine, or clear the filters to see the
                full menu.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="btn-secondary mt-7 min-h-[44px] px-5"
              >
                Clear filters
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <GsapReveal className="mt-20 overflow-hidden bg-[#0B0A08] text-[#F2EDE3]" variant="fade-up">
          <div className="grid md:grid-cols-2">
            <div className="relative aspect-[16/10] md:aspect-auto md:min-h-[360px]">
              <Image
                src="/assets/img/story/cgi-table-setting.jpg"
                alt="A candlelit place setting on a walnut table"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="photo-grade object-cover"
              />
            </div>
            <div className="flex flex-col justify-center px-6 py-12 sm:px-12 sm:py-16">
              <p className="eyebrow text-brass-ink">The chef&apos;s table</p>
              <h3 className="display mt-5 text-3xl leading-tight text-[#F2EDE3] sm:text-4xl">
                Can&apos;t decide? Let the kitchen guide you.
              </h3>
              <p className="mt-4 max-w-md text-sm font-light leading-[1.9] text-white/65">
                Tell us what you like and we will build a table around it, from
                a light rooftop dinner to a full celebration menu.
              </p>
              <div className="mt-8">
                <ButtonLink href="#book" className="shrink-0">
                  Reserve a table
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>
          </div>
        </GsapReveal>
      </div>
    </section>
  );
}
