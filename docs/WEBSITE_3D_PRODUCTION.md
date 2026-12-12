# The SkyView Rooftop — 3D production and website engineering

## Current implementation

The marketing website remains the root Next.js App Router application. This is not a separate demo or a replacement for the restaurant's actual venue media.

- The hero keeps the actual rooftop video at public/assets/video/TheSkyviewRooftop.mp4 and its real venue poster.
- A client-only React Three Fiber scene adds an art-directed walnut dining table, plate, seafood study, glassware, candle and cutlery on wide desktop screens. It is a stylised hospitality vignette, not a documentary photograph or a promise that the depicted dish is on the menu.
- The 3D component is dynamically imported only at viewport widths of at least 1024px. Its Canvas uses a capped device pixel ratio, low-power GPU preference, demand rendering outside the viewport, and a reduced-motion mode.
- Actual food and venue photographs in public/assets/img/ and public/assets/restuarant-img/ remain the source of truth for the menu and the premises.
- Booking enquiries collect visitor details and prepare a WhatsApp message through the existing restaurant number. A WhatsApp message is not a confirmed reservation. The team must confirm availability.
- Existing phone, email, Google Maps, gallery, menu search/filter, event links, SEO metadata, structured data, GSAP, Motion and Lenis integrations are retained.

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

    bunx playwright install --with-deps chromium

## Blender production

Install Blender 4.x with the glTF 2.0 exporter enabled. On an NVIDIA Windows workstation, install a Blender build with CUDA/OptiX support and up-to-date NVIDIA drivers. The script detects OptiX/CUDA devices and falls back to CPU when they are not available.

From the repository root:

    bun run 3d:build

The script generates:

- public/assets/3d/skyview-dining-vignette.blend — editable native Blender source.
- public/assets/3d/skyview-dining-vignette.glb — selected scene meshes and PBR materials for web integration.
- renders/3d/skyview-dining-vignette.png — Cycles preview render.
- public/assets/3d/manifest.json — output metadata and provenance note.

The initial scene is procedural. It does not download BlenderKit/Sketchfab/Poly Haven material and does not depend on paid AI generation services. No external 3D model or texture licence is required for this scene.

Optimize an exported model with:

    bun run 3d:optimize

The optimization command uses glTF Transform Draco geometry compression and WebP texture compression. Review the optimized GLB in the target browser before replacing a production asset. Compression is not automatically guaranteed to improve every model or texture.

## Asset and licensing register

| Asset group | Repository location | Provenance | External licence |
|---|---|---|---|
| Actual rooftop video | public/assets/video/ | Existing project asset | No third-party asset added; confirm business usage rights before external redistribution |
| Actual restaurant photos | public/assets/img/, public/assets/restuarant-img/ | Existing project assets | No third-party asset added; confirm business usage rights before external redistribution |
| Menu photographs | public/assets/img/menu/ | Existing project assets | No third-party asset added; do not imply that generated 3D dishes are the photographed dishes |
| Existing logos and display font | public/assets/images/, public/assets/font/ | Existing project assets | Existing licence/provenance should be retained and verified by the repository owner |
| Procedural 3D dining vignette | app/components/scene/RooftopTableScene.tsx, tools/blender/build_dining_vignette.py | Original project code and procedural geometry | No external models or textures |
| Three.js/R3F/Drei/glTF Transform | package dependencies | Open-source package dependencies | Three.js: MIT; React Three Fiber: MIT; Drei: MIT; glTF Transform: MIT. Preserve upstream notices if distributing package source/bundles |

No BlenderKit, Sketchfab, Poly Haven, Meshy, Tripo, ComfyUI or FLUX assets are included by this implementation. If an external asset is introduced later, record its exact source URL, creator, download date, licence and required attribution in this table before shipping.

## Known boundaries / not yet verified

- The Blender script is source code only until it has been run on a machine with Blender. A .blend, .glb and Cycles render must not be described as generated until those files exist.
- The connected GitHub environment cannot access the user's RTX 3070 Ti or local workstation. GPU model, VRAM availability, OptiX device detection and render time must be verified on that workstation.
- The browser hero uses the procedural real-time R3F scene. The exported Blender GLB pipeline is provided for future scene replacement/expansion; the current Canvas does not yet load that GLB.
- The booking enquiry opens WhatsApp. There is no reservation database, capacity check, confirmation workflow, email delivery service or payment flow in the existing website. Do not represent the enquiry form as a live reservation system.
- The menu data currently contains 14 named dishes and descriptions but does not include verified prices. The website deliberately does not invent prices.
- The repository's root render.yaml and many existing engineering reports describe a separate Skyview POS product/API workspace, not this root marketing website. They are left unchanged until the correct deployment ownership and target are established. The Next.js website deployment must not accidentally provision those POS API services.
- A local production build, real browser execution, Blender export and hardware-specific GPU QA require a runner/workstation with dependencies and browser/Blender execution access. CI results are the authoritative record for automated checks.
