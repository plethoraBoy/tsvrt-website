import { cn } from "@/utils/utils";

/* Deterministic positions so server and client renders always match. */
const STARS = Array.from({ length: 34 }, (_, index) => ({
  left: `${(index * 37 + 11) % 100}%`,
  top: `${(index * 53 + 7) % 62}%`,
  size: index % 7 === 0 ? 3 : index % 3 === 0 ? 2 : 1.5,
  duration: 5 + (index % 5),
  delay: (index % 8) * 0.8,
}));

/**
 * Decorative night-sky dust for the hero. Pure CSS, pointer-free,
 * hidden from assistive technology, still under reduced motion.
 */
export function StarField({ className }: { className?: string }) {
  return (
    <div
      className={cn("pointer-events-none overflow-hidden", className)}
      aria-hidden="true"
    >
      {STARS.map((star, index) => (
        <span
          key={index}
          className="absolute rounded-full bg-white"
          style={{
            left: star.left,
            top: star.top,
            width: star.size,
            height: star.size,
            animation: `star-twinkle ${star.duration}s ease-in-out ${star.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}
