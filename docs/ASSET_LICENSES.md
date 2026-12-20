# Third-party and media asset licensing

This repository update adds the following direct dependencies for the desktop WebGL scene and the Blender-to-glTF workflow:

| Package | Role | Licence |
|---|---|---|
| three | WebGL renderer and 3D primitives | MIT |
| @react-three/fiber | React renderer for Three.js | MIT |
| @react-three/drei | React Three Fiber helpers | MIT |
| @types/three | TypeScript definitions | MIT |
| @gltf-transform/cli | glTF/GLB optimisation CLI | MIT |
| @playwright/test | Browser regression testing | Apache-2.0 |

No paid service or external model/texture marketplace is required by the checked-in implementation.

Typography added for the anime redesign branch: Shippori Mincho and Zen Kaku Gothic New, both SIL Open Font License 1.1, loaded from Google Fonts through `next/font/google` (self-hosted at build time, no runtime requests to Google).

The host illustration in the story section is an original inline SVG authored in code (`app/components/anime/HostIllustration.tsx`). It contains no external artwork. Raster generation was attempted with the configured image services and failed on invalid credentials in that environment, which is recorded in `docs/ANIME_REDESIGN.md`.

The existing venue video, photographs, logo and font predate this branch. Their presence in the repository does not independently prove ownership or permission to redistribute them. Retain them for the website's existing use, and verify their provenance with the asset owner before reusing them outside the project.

The first authored dining vignette is procedural and created from code in this repository. The Blender scene script downloads no external geometry, HDRI, texture or material. If a future contributor imports assets from BlenderKit, Poly Haven, Sketchfab or any other source, add exact asset URL, creator, licence, attribution requirements and retrieval date to docs/WEBSITE_3D_PRODUCTION.md before committing them.
