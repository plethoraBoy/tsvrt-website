"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Search, SearchX, Sparkles, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Reveal } from "../components/motion/Reveal";
import { GsapReveal } from "../components/motion/GsapReveal";
import { ButtonLink } from "../components/ui/ButtonLink";
import { SectionHeading } from "../components/ui/SectionHeading";
import { menuCategories, menuItems, type MenuCategory } from "@/lib/site";
import { requestBooking } from "@/lib/booking";
import { eases, springs } from "@/lib/motion";
import { cn } from "@/utils/utils";

export default function MenuSection() {
  const [category, setCategory] = useState<MenuCategory>("All");
  const [query, setQuery] = useState("");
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

  const hasFilters = category !== "All" || query.trim().length > 0;

  const clearFilters = () => {
    setCategory("All");
    setQuery("");
  };

  return (
    <section id="menu" className="relative overflow-hidden bg-canvas2 section-y">
      <div className="container-x">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            index="02"
            label="The menu"
            title={
              <>
                Five cuisines. One{" "}
                <em className="signature not-italic text-brass">skyline.</em>
              </>
            }
            description="A menu built for sharing, grazing and long conversations. Search for a dish, or follow a cuisine."
            className="max-w-2xl"
          />

          <GsapReveal delay={0.1} className="w-full shrink-0 lg:max-w-xs">
            <label className="relative block">
              <span className="sr-only">Search the menu</span>
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search dishes…"
                className="field appearance-none pl-11 pr-11 [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear menu search"
                  className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-ink/5 hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </label>
          </GsapReveal>
        </div>

        <div
          data-gsap="chips"
          className="mt-8 flex flex-wrap gap-2"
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
                  "chip gap-2",
                  active
                    ? "border-brass bg-brass text-onbrass"
                    : "border-line/15 bg-transparent text-muted hover:border-line/30 hover:text-ink",
                )}
              >
                {item}
                <span
                  className={cn(
                    "text-[9px] tabular-nums",
                    active ? "text-onbrass/90" : "text-muted",
                  )}
                >
                  {counts.get(item) ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-line/10 pb-4 text-xs text-muted">
          <p aria-live="polite">
            <span className="font-semibold text-ink">{filtered.length}</span>{" "}
            {filtered.length === 1 ? "dish" : "dishes"}
            {category !== "All" ? ` · ${category}` : ""}
            {query.trim() ? ` · “${query.trim()}”` : ""}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[44px] font-medium text-brass transition-colors hover:text-brass-bright"
            >
              Clear filters
            </button>
          ) : (
            <span className="hidden sm:block">Select a dish to start a reservation</span>
          )}
        </div>

        <motion.div
          layout
          className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {filtered.map((item) => (
              <motion.a
                layout
                key={item.name}
                href="#book"
                onClick={(event) => {
                  event.preventDefault();
                  requestBooking({
                    message: `I'd like to try the ${item.name}.`,
                  });
                }}
                aria-label={`Reserve a table and mention ${item.name}`}
                initial={{ opacity: 0, scale: 0.97, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, transition: eases.quick }}
                transition={springs.soft}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.99 }}
                className="group relative overflow-hidden rounded-3xl border border-line/10 bg-surface text-left shadow-sm transition-colors duration-300 hover:border-brass/30"
              >
                <div className="relative aspect-[5/4] overflow-hidden bg-surface2">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                  <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/90 backdrop-blur-md">
                    {item.category}
                  </span>
                  {item.signature ? (
                    <span className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-[#C59135]/30 bg-black/40 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#C59135] backdrop-blur-md">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Signature
                    </span>
                  ) : null}
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold leading-snug text-ink">
                      {item.name}
                    </h3>
                    <span
                      className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-line/20"
                      title={item.vegetarian ? "Vegetarian" : "Non-vegetarian"}
                    >
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          item.vegetarian ? "bg-emerald-500" : "bg-rose-500",
                        )}
                        aria-hidden="true"
                      />
                      <span className="sr-only">
                        {item.vegetarian ? "Vegetarian" : "Non-vegetarian"}
                      </span>
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {item.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-line/10 pt-3">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                      {item.vegetarian ? "Vegetarian" : "Non-vegetarian"}
                    </span>
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-brass">
                      Reserve
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </motion.a>
            ))}
          </AnimatePresence>
        </motion.div>

        <AnimatePresence>
          {filtered.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={springs.soft}
              className="mt-8 flex flex-col items-center justify-center rounded-3xl border border-dashed border-line/20 bg-surface/60 px-6 py-16 text-center"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-line/15 bg-surface text-muted">
                <SearchX className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-ink">No dishes found</h3>
              <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
                Try a different dish or cuisine — or clear the filters to see the
                full menu.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="btn-secondary mt-5 min-h-[44px] px-5 text-xs"
              >
                Clear filters
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <GsapReveal
          className="mt-14 overflow-hidden rounded-[2rem] border border-line/10 bg-[#14120e] px-6 py-9 text-[#f4efe4] sm:px-10 sm:py-10"
          variant="fade-up"
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C59135]">
                The chef&apos;s table
              </p>
              <h3 className="display mt-3 text-3xl leading-tight text-[#f4efe4] sm:text-4xl">
                Can&apos;t decide? Let the kitchen guide you.
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80">
                Tell us what you like and we will build a table around it — from
                a light rooftop dinner to a full celebration menu.
              </p>
            </div>
            <ButtonLink href="#book" className="shrink-0">
              Reserve a table
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        </GsapReveal>
      </div>
    </section>
  );
}
