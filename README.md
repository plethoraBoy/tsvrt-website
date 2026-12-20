# The SkyView Rooftop

The SkyView Rooftop restaurant website — Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, GSAP, Motion and Lenis.

## Development

Requirements: Node.js 22+ and Bun 1.3+.

    bun install
    bun run dev

Open http://localhost:3000.

## Quality checks

    bun run typecheck
    bun run lint
    bun run build
    bunx playwright install --with-deps chromium
    bun run test:e2e

The Playwright suite covers the home page's restaurant sections, the WhatsApp reservation-enquiry payload, occasion prefill, reduced-motion behavior and horizontal overflow at common viewport widths.

## 3D asset workflow

A desktop-only React Three Fiber rooftop explorer (`#explore`) lets visitors orbit the terrace, jump between viewpoints, tap hotspots and switch day, sunset, evening and night atmospheres. Mobile keeps the real venue video and a photographic fallback, and does not load the WebGL scene.

To create editable Blender and web-exported GLB assets (requires Blender 4.x):

    bun run 3d:build

To optimize the generated GLB with Draco geometry and WebP textures:

    bun run 3d:optimize

See docs/WEBSITE_3D_PRODUCTION.md for output paths, GPU fallback, integration boundaries and asset regeneration details. See docs/ASSET_LICENSES.md for the dependency and media provenance record.

## Business functionality

- The restaurant address, contact details, hours, menu data and venue photos are held in lib/site.ts and the existing public assets.
- Menu content intentionally does not show prices because the current menu data does not contain verified prices.
- The reservation form prepares an enquiry message in the restaurant's existing WhatsApp account. It does not check live table availability or confirm a booking. The restaurant team must confirm.
- The existing phone, email, WhatsApp, Google Maps, menu, gallery, celebration links, metadata, sitemap, robots and Restaurant structured data are retained.

## Deployment note

The root render.yaml currently describes Skyview POS API services rather than this root Next.js restaurant marketing website. Review deployment ownership and the intended hosting target before using that Blueprint. Do not provision the POS services as part of this website deployment.
