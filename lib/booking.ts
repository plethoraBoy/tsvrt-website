export type BookingPrefill = {
  occasion?: string;
  message?: string;
};

/**
 * Routes menu and occasion CTAs into the reservation section while preserving
 * the context the visitor selected. The form sends an enquiry through the
 * restaurant's existing WhatsApp contact; it does not confirm availability.
 */
export function requestBooking(prefill: BookingPrefill = {}) {
  if (typeof window === "undefined") return;

  window.dispatchEvent(
    new CustomEvent<BookingPrefill>("skyview:booking-prefill", {
      detail: prefill,
    }),
  );
  window.dispatchEvent(new Event("skyview:anchor-scroll"));
  window.location.hash = "book";
}
