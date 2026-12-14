type HostIllustrationProps = {
  className?: string;
};

/* Deterministic lit windows in the skyline silhouette. */
const WINDOWS: Array<[number, number]> = [
  [96, 516], [150, 544], [214, 500], [286, 534], [352, 512], [430, 548],
  [498, 506], [570, 532], [646, 518], [724, 544], [802, 510], [884, 536],
  [958, 514], [1036, 542], [1108, 522],
];

/* Festoon bulb positions following the sagging wire curve. */
const BULBS: Array<[number, number]> = [
  [90, 196], [250, 246], [430, 272], [610, 274], [790, 254], [960, 222], [1110, 192],
];

/* Drifting sakura petals frozen in the painted sky. */
const PETALS: Array<[number, number, number]> = [
  [140, 300, -24], [300, 380, 18], [470, 320, -12], [620, 420, 30],
  [760, 340, -28], [980, 390, 14], [1080, 310, -18], [220, 470, 26],
];

/**
 * Original code-authored anime illustration: a host silhouette greeting the
 * evening against a hand-painted twilight skyline. Purpose: anime film
 * poster atmosphere in the story section. It is a backlit silhouette with
 * no facial likeness, and the section captions it as artwork so it can never
 * be mistaken for a staff photograph or the real room. Raster generation was
 * attempted first; both configured image services returned invalid
 * credentials in this environment, so the art ships as inline SVG instead.
 */
export function HostIllustration({ className }: HostIllustrationProps) {
  return (
    <svg
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="host-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141B45" />
          <stop offset="0.45" stopColor="#5D549E" />
          <stop offset="0.72" stopColor="#D97B5A" />
          <stop offset="0.92" stopColor="#F6B183" />
          <stop offset="1" stopColor="#F8C498" />
        </linearGradient>
        <radialGradient id="host-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFE3B8" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#FFD9A8" stopOpacity="0.4" />
          <stop offset="1" stopColor="#FFD9A8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="host-dress" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1E2450" />
          <stop offset="1" stopColor="#0E1430" />
        </linearGradient>
      </defs>

      <rect width="1200" height="800" fill="url(#host-sky)" />
      <circle cx="880" cy="470" r="190" fill="url(#host-sun)" />
      <circle cx="880" cy="470" r="58" fill="#FFE3B8" opacity="0.9" />

      {/* Painted cloud bands warming toward the horizon. */}
      <g fill="#FFFFFF" opacity="0.14">
        <ellipse cx="260" cy="150" rx="220" ry="30" />
        <ellipse cx="1020" cy="120" rx="240" ry="32" />
        <ellipse cx="560" cy="210" rx="300" ry="26" />
      </g>
      <g fill="#F8C498" opacity="0.2">
        <ellipse cx="260" cy="168" rx="200" ry="14" />
        <ellipse cx="1020" cy="140" rx="220" ry="15" />
        <ellipse cx="560" cy="228" rx="280" ry="13" />
      </g>

      {/* Festoon wire and bulbs. */}
      <path d="M0 168 Q600 306 1200 152" fill="none" stroke="#0E1330" strokeWidth="3" opacity="0.85" />
      {BULBS.map(([x, y], index) => (
        <g key={index}>
          <circle cx={x} cy={y} r="17" fill="#FFD9A8" opacity="0.28" />
          <circle cx={x} cy={y} r="7" fill="#FFD9A8" />
        </g>
      ))}

      {/* Distant skyline with lit windows. */}
      <path
        fill="#141A3C"
        opacity="0.92"
        d="M0 800 V600 H70 V540 H150 V592 H230 V500 H292 V592 H372 V548 H448 V600 H528 V516 H586 V600 H664 V552 H744 V606 H824 V528 H884 V606 H962 V556 H1040 V600 H1120 V548 H1200 V800 Z"
      />
      {WINDOWS.map(([x, y], index) => (
        <rect key={index} x={x} y={y} width="8" height="11" rx="1.5" fill="#FFD9A8" opacity="0.85" />
      ))}

      {/* Terrace floor and rail. */}
      <rect x="0" y="606" width="1200" height="194" fill="#0C1128" />
      <rect x="0" y="598" width="1200" height="6" fill="#232A52" />
      {[120, 300, 480, 660, 1020, 1140].map((x) => (
        <rect key={x} x={x} y="604" width="5" height="52" fill="#232A52" />
      ))}

      {/* Potted greenery silhouettes. */}
      <g fill="#12291F">
        <path d="M36 660 h92 l-12 64 H48 Z" />
        <ellipse cx="62" cy="624" rx="34" ry="42" transform="rotate(-18 62 624)" />
        <ellipse cx="104" cy="614" rx="30" ry="48" transform="rotate(14 104 614)" />
        <ellipse cx="82" cy="598" rx="26" ry="36" />
      </g>

      {/* Host silhouette: backlit, no facial likeness. */}
      <g fill="url(#host-dress)">
        <circle cx="842" cy="222" r="17" />
        <ellipse cx="820" cy="262" rx="31" ry="37" />
        <path d="M791 286 Q790 242 820 232 Q853 240 850 288 Q848 326 840 344 L800 344 Q792 318 791 286 Z" />
        <rect x="811" y="292" width="18" height="34" rx="6" />
        <path d="M788 352 Q820 330 852 352 Q866 405 858 475 Q850 535 862 585 Q878 625 888 650 L754 650 Q758 600 774 560 Q784 515 780 460 Q776 400 788 352 Z" />
        <path d="M790 362 L760 445 L740 515 L760 528 L784 455 L800 382 Z" />
        <path d="M850 365 L870 455 L876 530 L856 535 L842 460 L838 382 Z" />
        <circle cx="749" cy="523" r="9" />
        <circle cx="866" cy="538" r="9" />
        <ellipse cx="792" cy="652" rx="18" ry="5" />
        <ellipse cx="853" cy="652" rx="18" ry="5" />
      </g>
      <g transform="rotate(-14 725 545)">
        <rect x="682" y="492" width="84" height="110" rx="6" fill="#252C55" stroke="#F8C498" strokeWidth="2.5" />
        <rect x="695" y="505" width="58" height="84" rx="3" fill="none" stroke="#F8C498" strokeOpacity="0.55" strokeWidth="1.5" />
      </g>
      <path d="M852 356 Q865 405 858 475 Q850 535 862 585 Q878 625 886 646" fill="none" stroke="#F0924F" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      <path d="M849 268 Q857 300 851 334" fill="none" stroke="#F0924F" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />

      {/* Sakura petals frozen mid-drift. */}
      {PETALS.map(([x, y, rotate], index) => (
        <ellipse
          key={index}
          cx={x}
          cy={y}
          rx="11"
          ry="7"
          fill="#F4B8CC"
          opacity="0.8"
          transform={`rotate(${rotate} ${x} ${y})`}
        />
      ))}
    </svg>
  );
}
