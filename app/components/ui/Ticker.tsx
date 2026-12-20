const phrases = [
  "Multicuisine",
  "Rooftop views",
  "Live music",
  "Private dining",
  "Banquet floor",
  "Ambattur · Chennai",
];

/**
 * Continuous marquee strip between the hero and the story. Two identical
 * groups make the -50% loop seamless; the second is hidden from assistive
 * technology. Pauses on hover, and never moves under reduced motion.
 */
export function Ticker() {
  return (
    <div
      data-gsap="ticker"
      className="group relative overflow-hidden border-y border-line/15 bg-ink py-4 text-canvas"
    >
      <div className="flex w-max animate-marquee [--duration:44s] group-hover:[animation-play-state:paused]">
        {[0, 1].map((copy) => (
          <div
            key={copy}
            aria-hidden={copy === 1 ? "true" : undefined}
            className="flex shrink-0 items-center"
          >
            {phrases.map((phrase) => (
              <span key={phrase} className="flex items-center">
                <span className="whitespace-nowrap px-7 font-display text-xl leading-none tracking-wide sm:text-2xl">
                  {phrase}
                </span>
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rotate-45 bg-brass/80"
                />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
