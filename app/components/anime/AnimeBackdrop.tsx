import { cn } from "@/utils/utils";

type AnimeBackdropProps = {
  /** Which sky layer to draw. All layers are decorative atmosphere art. */
  variant?: "skyline" | "clouds" | "petals" | "full";
  className?: string;
  /** Number of drifting sakura petals for the petals and full variants. */
  petalCount?: number;
};

/* Deterministic window lights so server and client renders always match. */
const WINDOWS: Array<[number, number]> = [
  [70, 150], [128, 172], [206, 138], [318, 164], [402, 122], [486, 158],
  [560, 178], [640, 132], [724, 168], [812, 146], [896, 176], [972, 128],
  [1058, 160], [1140, 142], [1228, 170], [1310, 136], [1382, 162],
];

function SkylineLayer() {
  return (
    <svg
      viewBox="0 0 1440 240"
      preserveAspectRatio="none"
      className="absolute inset-x-0 bottom-0 h-[34%] w-full text-midnight/55"
      aria-hidden="true"
      focusable="false"
    >
      {/* Stepped tower silhouette with one domed block, drawn as generic
          city atmosphere. It is a graphic layer, not a venue likeness. */}
      <path
        fill="currentColor"
        d="M0 240 V168 H64 V138 H118 V172 H176 V108 H224 V172 H292 V148 H352 V182 H414 V96 H458 V182 H528 V140 H586 V188 H648 V118 H700 V188 H764 V152 H826 V198 H884 V106 H932 V186 H1002 V150 H1064 V194 H1128 V128 H1176 V186 H1244 V142 H1306 V178 H1370 V156 H1440 V240 Z"
      />
      <path fill="currentColor" d="M884 106 Q908 72 932 106 Z" />
      {WINDOWS.map(([x, y], index) => (
        <rect key={index} x={x} y={y} width="7" height="10" rx="1.5" fill="#F8C498" opacity="0.85" />
      ))}
    </svg>
  );
}

function CloudsLayer() {
  return (
    <svg
      viewBox="0 0 1440 320"
      preserveAspectRatio="none"
      className="anime-cloud-drift absolute inset-x-0 top-0 h-[46%] w-full"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="#FFFFFF" opacity="0.16">
        <ellipse cx="220" cy="78" rx="190" ry="34" />
        <ellipse cx="320" cy="60" rx="130" ry="28" />
        <ellipse cx="1080" cy="64" rx="210" ry="36" />
        <ellipse cx="1210" cy="46" rx="120" ry="26" />
        <ellipse cx="700" cy="120" rx="260" ry="30" />
      </g>
      <g fill="#F8C498" opacity="0.16">
        <ellipse cx="220" cy="96" rx="180" ry="18" />
        <ellipse cx="1080" cy="84" rx="200" ry="18" />
        <ellipse cx="700" cy="136" rx="240" ry="16" />
      </g>
    </svg>
  );
}

function PetalsLayer({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        const width = 9 + (index % 3) * 4;
        return (
          <span
            key={index}
            className="sakura-petal"
            style={{
              left: `${(index * 37 + 6) % 96}%`,
              width,
              height: Math.round(width * 0.72),
              animationDuration: `${10 + (index % 5) * 3}s`,
              animationDelay: `${-((index * 2.7) % 14)}s`,
            }}
            aria-hidden="true"
          />
        );
      })}
    </>
  );
}

/**
 * Anime background-art layer: hand-drawn skyline silhouette, drifting cloud
 * bands, and falling sakura petals. Purpose: cinematic twilight depth behind
 * the real venue photography and film, without inventing venue architecture.
 * Pure SVG and CSS, hidden from assistive technology, never interactive,
 * and removed entirely under reduced motion (see globals.css).
 */
export function AnimeBackdrop({
  variant = "full",
  className,
  petalCount = 10,
}: AnimeBackdropProps) {
  const showClouds = variant === "clouds" || variant === "full";
  const showSkyline = variant === "skyline" || variant === "full";
  const showPetals = variant === "petals" || variant === "full";

  return (
    <div
      data-anime-backdrop={variant}
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      aria-hidden="true"
    >
      {showClouds ? <CloudsLayer /> : null}
      {showSkyline ? <SkylineLayer /> : null}
      {showPetals ? <PetalsLayer count={petalCount} /> : null}
    </div>
  );
}
