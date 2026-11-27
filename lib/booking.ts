export type BookingPrefill = {
  occasion?: string;
  message?: string;
};

/**
 * Scrolls to the reservation section. Kept as a shared helper so menu cards,
 * celebration tiles and occasion cards can link to booking without coupling.
 */
export function requestBooking(_prefill: BookingPrefill = {}) {
  void _prefill;
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("skyview:anchor-scroll"));
  window.location.hash = "book";
}
