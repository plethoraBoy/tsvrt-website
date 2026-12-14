# The SkyView Rooftop — 3D production and website engineering

## Current implementation

The marketing website is the root Next.js App Router application. The 3D work is part of the real restaurant site, not a separate demo, and it never replaces the restaurant's actual venue media.

- The homepage opens on a persistent, full-viewport WebGL canvas (`app/components/scene/SkyviewWorld.tsx`): the primary interface of the first screen. It loads `public/assets/3d/skyview-rooftop.glb` into a React Three Fiber scene with a cinematic fly-in opening (skippable), drag-to-look camera, raycastable gold hotspot meshes, four atmosphere states (Day/Sunset/Evening/Night) driven by real scene lighting, and four viewpoint fly-tos. Scroll over the first viewport scrubs the camera along the viewpoint path and the atmosphere through the evening; scrolling is never hijacked and the page continues normally below the world.
- All conventional content (nav, menu, gallery, reservations, contact, footer) lives below the world in normal document flow, so business actions and SEO remain fully accessible without waiting for 3D.

- The hero plays the restaurant's own rooftop film at `public/assets/video/TheSkyviewRooftop.mp4`, trimmed to its clean tables-and-skyline segment (21 s, ~4.65 MB), with the real venue still `public/assets/restuarant-img/hero-poster.jpg` as poster. Playback is user-controlled (play/pause, mute) and does not autoplay for visitors who prefer reduced motion.
- Section 04 (`#explore`) runs `app/components/scene/RooftopExplorer.tsx`: a React Three Fiber view of the rooftop terrace loaded from `public/assets/3d/skyview-rooftop.glb`. Visitors can orbit/zoom, jump between four viewpoints (Overview, Rooftop tables, Sign wall, From the edge), select five hotspots (Rooftop dining, The sign wall, Live music corner, Banquet & counter, City views) and switch between Day, Sunset, Evening and Night atmospheres. The controls are ordinary DOM buttons, so they are keyboard accessible; the gold markers in the canvas are also tappable.
- Scroll-driven cinematic storytelling: while `#explore` is scrolled through the viewport (desktop only, never under reduced motion), a GSAP ScrollTrigger pin scrubs the atmosphere from Day → Sunset → Evening → Night and moves the camera along the rooftop viewpoint path. The pin is scrolled, not hijacked: normal scrolling continues and the section unpins at its end. Orbit controls are disabled while pinned and restored immediately after. All ScrollTriggers are killed on unmount and on breakpoint change.
- The Blender still-life render `public/assets/img/story/cgi-table-setting.jpg` illustrates the chef's-table band in the menu section. It is a generated illustration of a place setting, clearly labelled as such, not a photograph of a menu dish.
- Actual food and venue photographs in `public/assets/img/` and `public/assets/restuarant-img/` remain the source of truth for the menu and the premises. The 14 menu cut-outs were flattened onto the warm backdrop with `tools/prep-assets.mjs`; no dish, price or review was invented.
- Booking enquiries collect visitor details and prepare a WhatsApp message through the existing restaurant number. A WhatsApp message is not a confirmed reservation; the team must confirm availability. The form says so.
- Existing phone, email, Google Maps, gallery lightbox, menu search/filter, event links, SEO metadata, structured data, GSAP, Motion and Lenis integrations are retained.

## Development

Requirements: Node.js 22+ and Bun 1.3+ (the lockfile package manager is Bun 1.4.5).

    bun install
    bun run dev

Quality commands:

    bun run typecheck
    bun run lint
    bun run build
    bun run test:e2e

Playwright browser setup:

    bunx playwright install chromium

The Playwright config drives the dev server from `127.0.0.1`; `next.config.js` lists that origin in `allowedDevOrigins` because Next otherwise blocks its dev resources and client hydration stalls (a development-only concern).

## Blender production

The 3D assets were authored locally in **Blender 5.3** on an NVIDIA RTX 3070 Ti using Cycles with OptiX, and exported with the built-in glTF 2.0 exporter. Blender is required only to regenerate assets; the website ships the exported files.

From the repository root:

    bun run 3d:rooftop   # rebuild the interactive rooftop environment
    bun run 3d:build     # rebuild the dining still life

| Command | Script | Output |
|---|---|---|
| `3d:rooftop` | `tools/blender/build_rooftop_environment.py` | `public/assets/3d/skyview-rooftop.glb` + `renders/3d/rooftop-environment.png` |
| `3d:build` | `tools/blender/build_dining_vignette.py` | `renders/3d/skyview-dining-vignette.png` (+ editable `.blend`) |

Editable Blender sources are kept in `tools/blender/` (`skyview-rooftop-environment.blend`, `skyview-dining-vignette.blend`). Blender `.blend1` backups and the `renders/` preview folder are git-ignored working files.

The exported rooftop GLB is ~3.3 MB and deliberately carries only geometry and standard PBR materials: procedural node materials do not survive glTF export, so the explorer re-applies canvas-generated stone and bamboo textures and drives the practical bulbs per atmosphere. Mesh count is kept low (~12.9k vertices) for mobile GPUs; the Canvas caps device pixel ratio, stops rendering while off screen, and shows a real photograph as a fallback until the model loads or if WebGL is unavailable.

Optional compression:

    bun run 3d:optimize

This writes `skyview-rooftop.optimized.glb` using glTF Transform (Draco geometry, WebP textures). Always open the optimized file in the target browser before replacing the production GLB; compression does not automatically improve every model.

## Asset and licensing register

| Asset group | Repository location | Provenance | External licence |
|---|---|---|---|
| Actual rooftop video | public/assets/video/ | Existing project asset, re-cut locally | No third-party asset added; confirm business usage rights before external redistribution |
| Actual restaurant photos | public/assets/img/, public/assets/restuarant-img/ | Existing project assets | No third-party asset added; confirm business usage rights before external redistribution |
| Menu photographs | public/assets/img/menu/ | Existing project assets, flattened onto a backdrop | No third-party asset added; do not imply that 3D renders are the photographed dishes |
| Existing logos and display font | public/assets/images/, public/assets/font/ | Existing project assets | Existing licence/provenance should be retained and verified by the repository owner |
| Interactive rooftop environment | app/components/scene/RooftopExplorer.tsx, tools/blender/build_rooftop_environment.py, public/assets/3d/skyview-rooftop.glb | Original project code and procedural geometry, modelled from venue photographs | No external models or textures |
| Dining still-life render | tools/blender/build_dining_vignette.py, public/assets/img/story/cgi-table-setting.jpg | Original project code and procedural geometry | No external models or textures |
| Three.js/R3F/Drei/glTF Transform | package dependencies | Open-source package dependencies | Three.js: MIT; React Three Fiber: MIT; Drei: MIT; glTF Transform: MIT. Preserve upstream notices if distributing package source/bundles |

No BlenderKit, Sketchfab, Poly Haven, Meshy, Tripo, ComfyUI or FLUX assets are included. If an external asset is introduced later, record its exact source URL, creator, download date, licence and required attribution in this table before shipping.

## Known boundaries

- The 3D rooftop is an **illustrative model** built from photographs of the real terrace, not a measured architectural survey. Its layout and furniture arrangement must not be presented as a verified floor plan. The website labels it as illustrative.
- The hero is the real venue film; the interactive environment lives in its own section so the hero stays fast and content-accessible.
- The 3D markers and the atmosphere/viewpoint controls are the interactive layer. Hotspot details are supplementary; the section heading and description carry the same information for non-visual users.
- The Blender scripts require Blender 5.x on the workstation; the website itself only needs the exported GLB. GPU render times depend on the local RTX 3070 Ti and are not part of the web build.
- The booking enquiry opens WhatsApp. There is no reservation database, capacity check, confirmation workflow, email delivery service or payment flow in this website. Do not represent the enquiry form as a live reservation system.
- The menu data contains 14 named dishes and descriptions but no verified prices. The website deliberately does not invent prices.
- The repository's root render.yaml and many existing engineering reports describe a separate Skyview POS product/API workspace, not this root marketing website. They are left unchanged until deployment ownership is established; this website's deployment must not provision those POS services.
