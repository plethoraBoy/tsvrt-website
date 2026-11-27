"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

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
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-brass/25 bg-brass/10 text-brass-ink">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="display mt-6 text-5xl leading-[0.98] text-ink sm:text-6xl">
          A small hiccup in the <em className="signature not-italic text-brass-ink">kitchen.</em>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-muted">
          Something went wrong while loading this page. Please try again. If it
          keeps happening, call us on +91 9080 226 632.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={reset} className="btn-primary gap-2">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <Link href="/" className="btn-secondary">
            Back to the rooftop
          </Link>
        </div>
      </div>
    </main>
  );
}
