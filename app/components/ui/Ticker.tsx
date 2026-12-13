const items = [
  "Multicuisine",
  "Rooftop views",
  "Live music",
  "Private dining",
  "Banquet floor",
  "Ambattur · Chennai",
];

// Static hairline strip. The marquee loop was decoration with no job; the
// words carry the section just as well at rest.
export function Ticker() {
  return (
    <div
      data-gsap="ticker"
      className="border-y border-line/10 bg-ink text-canvas"
    >
      <p className="container-x flex flex-wrap items-center justify-center gap-x-8 gap-y-2 py-3.5 text-center sm:justify-between">
        {items.map((item) => (
          <span
            key={item}
            className="whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.22em]"
          >
            {item}
          </span>
        ))}
      </p>
    </div>
  );
}
