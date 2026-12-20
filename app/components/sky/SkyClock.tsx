"use client";

import { useEffect, useState } from "react";
import { cn } from "@/utils/utils";

function chennaiTime() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

/**
 * Live wall clock in the restaurant's own timezone. Renders a neutral label
 * on the server, then the real time after mount, so hydration always matches.
 */
export function SkyClock({ className }: { className?: string }) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setTime(chennaiTime());
    update();
    const id = window.setInterval(update, 30_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span className={cn("inline-flex items-center gap-2.5 tabular-nums", className)}>
      <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brass opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brass" />
      </span>
      <span className="text-[10px] font-semibold uppercase tracking-[0.22em]">
        {time ? `${time} IST` : "Chennai"}
      </span>
    </span>
  );
}
