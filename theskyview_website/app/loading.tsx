export default function Loading() {
  return (
    <main
      id="main-content"
      className="flex min-h-[100svh] flex-col items-center justify-center gap-5 bg-canvas"
      aria-busy="true"
      aria-label="Loading The SkyView Rooftop"
    >
      <span className="signature text-4xl text-ink">SkyView</span>
      <span className="relative block h-px w-40 overflow-hidden bg-line/15">
        <span className="absolute inset-y-0 left-0 w-1/2 animate-[marquee_1.4s_ease-in-out_infinite] bg-brass" />
      </span>
      <span className="sr-only">Loading…</span>
    </main>
  );
}
