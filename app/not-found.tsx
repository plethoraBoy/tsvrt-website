import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Compass } from "lucide-react";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you were looking for could not be found.",
};

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-canvas px-5 pb-20 pt-32"
    >
      <div
        className="pointer-events-none absolute left-1/2 top-1/3 h-96 w-96 -translate-x-1/2 rounded-full bg-brass/[0.07] blur-3xl"
        aria-hidden="true"
      />
      <div className="relative z-10 max-w-xl text-center">
        <p className="eyebrow justify-center">
          <span className="text-brass-ink">404</span>
          <span className="eyebrow-line" aria-hidden="true" />
          Off the map
        </p>
        <h1 className="display mt-6 text-5xl leading-[0.98] text-ink sm:text-7xl">
          This table doesn&apos;t <em className="signature not-italic text-brass-ink">exist.</em>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-muted">
          The page you were looking for has moved, or never made it past the
          host stand. Let us take you back to the rooftop.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="btn-primary group">
            Back to the rooftop
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
          <Link href="/#menu" className="btn-secondary gap-2">
            <Compass className="h-4 w-4" aria-hidden="true" />
            Explore the menu
          </Link>
        </div>
      </div>
    </main>
  );
}
