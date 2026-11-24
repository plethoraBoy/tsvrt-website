import type { CSSProperties } from "react";

const items = [
  "Multicuisine",
  "Rooftop views",
  "Live music",
  "Private dining",
  "Banquet floor",
  "Ambattur · Chennai",
];

function TickerRow({ hidden = false }: { hidden?: boolean }) {
  return (
    <div
      className="flex shrink-0 items-center gap-8 px-4 py-3.5"
      aria-hidden={hidden || undefined}
    >
      {items.map((item) => (
        <span key={item} className="flex items-center gap-8 whitespace-nowrap">
          <span className="text-[11px] font-medium uppercase tracking-[0.22em]">
            {item}
          </span>
          <span className="h-1 w-1 rounded-full bg-canvas/50" aria-hidden="true" />
        </span>
      ))}
    </div>
  );
}

export function Ticker() {
  return (
    <div
      data-gsap="ticker"
      className="relative overflow-hidden border-y border-line/10 bg-ink text-canvas"
    >
      <div
        className="flex w-max animate-marquee motion-reduce:animate-none"
        style={{ "--duration": "42s" } as CSSProperties}
      >
        <TickerRow />
        <TickerRow hidden />
      </div>
    </div>
  );
}
