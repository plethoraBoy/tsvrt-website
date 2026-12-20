"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Search, SearchX, Sparkles, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { GsapReveal } from "../components/motion/GsapReveal";
import { ButtonLink } from "../components/ui/ButtonLink";
import { SectionHeading } from "../components/ui/SectionHeading";
import { AnimeBackdrop } from "../components/anime/AnimeBackdrop";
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
    <section id="menu" data-scene="6" className="relative overflow-hidden bg-canvas2 section-y">
      <AnimeBackdrop variant="clouds" />
      <div className="container-x relative">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            index="02"
            label="The menu"
            title={
              <>
                Five cuisines. One{" "}
                <em className="signature not-italic text-brass-ink">skyline.</em>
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
          className="no-scrollbar mt-10 flex gap-x-6 overflow-x-auto border-b border-line/15"
          role="group"
          aria-label="Filter menu by cuisine"
        >
          {menuCategories.map((item, itemIndex) => {
            const active = category === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                aria-pressed={active}
                className={cn(
                  "-mb-px flex min-h-[48px] shrink-0 items-baseline gap-2 border-b-2 pb-3 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200",
                  active
                    ? "border-brass text-ink"
                    : "border-transparent text-muted hover:text-ink",
                )}
              >
                <span className="text-[9px] tabular-nums text-brass-ink">
                  {String(itemIndex).padStart(2, "0")}
                </span>
                {item}
                <span className="text-[9px] tabular-nums text-muted">
                  {counts.get(item) ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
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
              className="min-h-[44px] font-medium text-brass-ink transition-colors hover:text-brass-deep"
            >
              Clear filters
            </button>
          ) : (
            <span className="hidden sm:block">Tap a dish to plan your table</span>
          )}
        </div>

        <motion.div
          layout
          className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {filtered.map((item, index) => (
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
                className="group relative flex flex-col border border-line/15 bg-surface p-2.5 text-left transition-colors duration-300 hover:border-line/35"
              >
                <div className="corner-ticks relative aspect-[4/3] overflow-hidden bg-midnight [--tick-color:rgb(255_255_255/0.5)]">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="photo-grade object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    <span className="h-1 w-1 rounded-full bg-sunset" aria-hidden="true" />
                    {item.category}
                  </span>
                  <span className="absolute bottom-3 right-3 text-[10px] font-semibold tabular-nums tracking-[0.18em] text-white/60">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {item.signature ? (
                    <span className="absolute left-3 top-3 flex items-center gap-1.5 bg-midnight/85 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-sunset">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Signature
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-1 flex-col px-1.5 pb-2 pt-4">
                  <div className="flex items-start justify-between gap-3 border-b border-line/10 pb-2.5">
                    <h3 className="display text-[1.35rem] leading-snug text-ink">
                      {item.name}
                    </h3>
                    <span
                      className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-line/25"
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
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">
                    {item.description}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-5">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">
                      {item.vegetarian ? "Vegetarian" : "Non-vegetarian"}
                    </span>
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-brass-ink">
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
              className="mt-8 flex flex-col items-center justify-center border border-dashed border-line/25 bg-surface/60 px-6 py-16 text-center"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-line/15 bg-surface text-muted">
                <SearchX className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-ink">No dishes found</h3>
              <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
                Try a different dish or cuisine, or clear the filters to see the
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
          className="mt-16 overflow-hidden bg-midnight text-[#f4efe4]"
          variant="fade-up"
        >
          <div className="grid md:grid-cols-2">
            <div className="corner-ticks relative aspect-[16/10] md:aspect-auto md:min-h-[320px] [--tick-color:rgb(255_255_255/0.4)]">
              <Image
                src="/assets/img/story/cgi-table-setting.jpg"
                alt="A candlelit place setting on a walnut table"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="photo-grade object-cover"
              />
            </div>
            <div className="flex flex-col justify-center px-6 py-9 sm:px-10 sm:py-12">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-sunset">
                The chef&apos;s table
              </p>
              <h3 className="display mt-3 text-3xl leading-tight text-[#f4efe4] sm:text-4xl">
                Can&apos;t decide? Let the kitchen guide you.
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">
                Tell us what you like and we will build a table around it, from
                a light rooftop dinner to a full celebration menu.
              </p>
              <div className="mt-7">
                <ButtonLink href="#book" className="shrink-0">
                  Reserve a table
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>
          </div>
        </GsapReveal>
      </div>
    </section>
  );
}
