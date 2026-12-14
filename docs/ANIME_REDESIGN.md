# SkyView Rooftop: anime-inspired redesign

Branch: `redesign/anime-skyview`. Business content is unchanged: restaurant
identity, address, phone, email, hours, menu items and descriptions, gallery
assets, WhatsApp reservation enquiry, occasion prefill, maps links, metadata,
structured data, sitemap and robots all come from the pre-redesign site and
`lib/site.ts` (untouched by this redesign). No prices were invented; the menu
still carries no prices because none are verified in the source data. The
reservation flow is still an enquiry prepared for WhatsApp, not a confirmed
booking.

## Design read

Reading this as: a premium single-page restaurant site for evening diners,
in a cinematic anime twilight language, dial ENERGY 3 / RHYTHM 2 / MOTION 3.

One-line reasons for the major decisions:

- Midnight indigo canvas: the default view is a Chennai rooftop after sunset,
  so the page itself sits in the night sky the venue looks over.
- Moonlight ivory ink: warm light text reads as moonlight on the same indigo.
- Sunset orange accent: golden hour over the skyline is the hero moment, so
  the one accent color is reserved for actions, markers and focus.
- Sakura, lavender and turquoise: secondary sky tints used only in decorative
  layers (petals, cloud undersides, gradient strokes), never for body text.
- New fonts: Shippori Mincho for display headings and Zen Kaku Gothic New
  for eyebrows and labels, both SIL Open Font License families self-hosted
  through `next/font/google`. The restaurant signature face is kept for the
  wordmark and headline accents. Reason: a Japanese serif with Latin glyphs
  gives English headlines the same stroke contrast as anime poster titles,
  without loading a webfont service at runtime.
- Real film and photographs stay the venue truth: anime art direction is
  layered over them (grade, drawn clouds, petals, silhouette), never a
  replacement building or fictional interior.
- One repeated motif (sakura-to-sunset brush stroke on every eyebrow): a
  single identity gesture that ties sections together without decoration
  stacking.

## What changed

- Design tokens in `app/globals.css` and `tailwind.config.js`: canvas, ink
  and brass tokens remapped to indigo, ivory and sunset in both day and night
  themes, plus `sunset`, `sakura`, `lavender`, `turquoise` and `midnight`
  colors. Text-safe sunset values keep small text at or above 4.5:1 on light
  surfaces.
- `app/components/anime/AnimeBackdrop.tsx`: original inline SVG skyline and
  cloud bands plus CSS sakura petals. Pure code, no image assets, hidden from
  assistive technology, pointer-free, and removed under reduced motion.
- Hero: twilight grade over the real rooftop film, drawn cloud and skyline
  layers, drifting petals, sunset eyebrow stroke. Copy, video controls and
  reservation and menu calls to action are unchanged.
- Sections: cloud or petal layers behind About, Experience, Menu, Events,
  Banquet, Gallery and Contact; full sky layers in the reservation finale;
  skyline layer in the footer call to action. Menu, gallery, occasions,
  banquet and contact compositions keep their existing structure, data and
  interactions.
- Character art: `app/components/anime/HostIllustration.tsx`, an original
  backlit host silhouette against a painted twilight skyline, shown as a
  captioned interlude in the story section. Reason: anime poster atmosphere
  with no facial likeness, so it can never be mistaken for staff or the real
  room. Raster generation was attempted first; both configured image
  services returned invalid credentials in this environment, so the art
  ships as inline SVG authored in code.
- 3D explorer: atmosphere skies and fog retuned to lavender day, peach
  sunset, indigo evening and deep night; hotspot markers and controls moved
  from gold to sunset. Orbit, viewpoints, hotspots, atmosphere buttons and
  the scroll pin behave exactly as before.
- Cursor, navbar, buttons, fields and chips follow the new tokens; the
  custom cursor ring uses sakura over interactive elements.

## Motion and accessibility

- Existing GSAP ScrollTrigger pin, reveals, parallax, Motion transitions and
  Lenis scrolling are reused unchanged; no new animation dependencies.
- Petals and cloud drift are CSS-only, disabled under
  `prefers-reduced-motion`, and never block pointer input.
- The hero video keeps play, pause and mute controls and does not autoplay
  under reduced motion. The 3D explorer keeps its photographic fallback and
  desktop-only pin.
- Focus outlines use the text-safe sunset token in both themes.

## Assets and licensing

No external images or models were added. The skyline, clouds,
petals and host illustration are original vector and CSS shapes
authored in `AnimeBackdrop.tsx` and `HostIllustration.tsx`. Display and label fonts are Shippori Mincho and
Zen Kaku Gothic New under the SIL Open Font License 1.1, self-hosted by
`next/font/google` with unicode-range subsets. All photography and film
remain the existing venue assets recorded in
`docs/WEBSITE_3D_PRODUCTION.md`.

## Verification

Recorded after implementation on this branch: `bun run typecheck`,
`bun run lint`, `bun run build` and `bun run test:e2e`, plus a desktop
browser pass for the hero, explorer pin, cursor and reduced-motion fallback.
See the commit history on `redesign/anime-skyview` for the exact results.
