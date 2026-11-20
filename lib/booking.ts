export type BookingPrefill = {
  occasion?: string;
  message?: string;
};

/**
 * Lets menu cards, celebration tiles and occasion cards hand context to the
 * reservation form without coupling the sections together.
 */
export function requestBooking(prefill: BookingPrefill = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<BookingPrefill>("skyview:booking-prefill", {
      detail: prefill,
    }),
  );
  const target = document.querySelector("#book");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target?.scrollIntoView({
    behavior: reduce ? "auto" : "smooth",
    block: "start",
  });

  // Move keyboard focus into the form once the scroll has settled.
  window.setTimeout(
    () => document.getElementById("booking-name")?.focus({ preventScroll: true }),
    reduce ? 0 : 650,
  );
}
