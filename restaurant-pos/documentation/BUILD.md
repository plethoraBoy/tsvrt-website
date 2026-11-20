# Build and release

Commands below assume Corepack/pnpm 10.15.0 is active. On machines without a global `pnpm`, prefix
them with `npx --yes pnpm@10.15.0`.

## Web + backend

```bash
pnpm build
pnpm --filter @restaurant-pos/backend start   # http://localhost:4000
pnpm --filter @restaurant-pos/web start       # http://localhost:3000
```

The web build emits Next.js standalone output at:

```text
apps/web/.next/standalone/apps/web/server.js
```

`scripts/prepare-standalone.mjs` runs after `next build` and copies `.next/static` and `public` into
that nested project. The web `start` script invokes the prepared server directly, so the backend must
be running for login, dashboard, and other API-backed screens.

Swagger is available at `http://localhost:4000/docs`; `/health` is deliberately outside the `/api`
global prefix.

The backend build also copies `backend/assets/fonts` into `dist/assets`. These bundled Noto Sans Tamil
fonts are licensed under the SIL Open Font License (see `backend/assets/fonts/OFL.txt`) and are used
only when a receipt contains Tamil text.

## Shared packages

All shared packages expose TypeScript source through workspace exports and are typechecked with:

```bash
pnpm typecheck
```

The Next.js app includes the POS workspace packages in `transpilePackages` until they are compiled to
distributable JavaScript. Mobile and desktop resolve the same packages through workspace exports.

## Desktop

```bash
pnpm --filter @restaurant-pos/desktop build:win        # NSIS installer (Windows)
pnpm --filter @restaurant-pos/desktop build:mac        # dmg/zip (run on macOS)
pnpm --filter @restaurant-pos/desktop build:linux      # AppImage/deb (run on Linux)
pnpm --filter @restaurant-pos/desktop build:unpacked   # unpacked smoke-test build
```

Installers and unpacked output are written to `apps/desktop/dist-installers/`. Before packaging,
`prepare-web.mjs` copies the web standalone server plus static/public assets into
`apps/desktop/resources/web/`.

`scripts/build-installer.mjs` sets a default update feed URL of `http://localhost:4000/updates` so
local builds do not fail on an undefined macro. Release builds should override it:

```bash
POS_UPDATE_URL=https://updates.example.com/ npx --yes pnpm@10.15.0 --filter @restaurant-pos/desktop build:win
```

Verified on Windows: NSIS x64, arm64, and combined installers were produced, and the packaged web
resources were inspected. macOS/Linux installers and a packaged-app runtime smoke test remain pending.

## Mobile

```bash
pnpm --filter @restaurant-pos/mobile build              # expo export --platform android
pnpm --filter @restaurant-pos/mobile start              # Expo dev server
pnpm --filter @restaurant-pos/mobile android
pnpm --filter @restaurant-pos/mobile ios
```

EAS builds require an Expo account:

```bash
pnpm --filter @restaurant-pos/mobile build:development
pnpm --filter @restaurant-pos/mobile build:preview
pnpm --filter @restaurant-pos/mobile build:production
```

Verified: `typecheck`, `lint`, `doctor` (20/20), locale audit, and Android `expo export`. EAS
artifacts and device/simulator runtime tests are not yet verified.

## Tests

```bash
pnpm test
POS_E2E_BASE_URL=http://127.0.0.1:4000 pnpm test:workflow
pnpm typecheck
```

The workflow test is skipped when `POS_E2E_BASE_URL` is not set. Start the backend before running it.

## Release checklist

- [ ] All checked items in `DEVELOPMENT_CHECKLIST.md` are verified on the target platform.
- [ ] `pnpm test`, `pnpm typecheck`, `pnpm build`, and `pnpm i18n:audit` pass from `restaurant-pos/`.
- [ ] `AUDIT_LEVEL=high pnpm security:audit` passes or findings are explicitly accepted.
- [ ] `POS_E2E_BASE_URL=<live-api> pnpm test:workflow` passes.
- [ ] PostgreSQL migrations and a clean demo seed are verified.
- [ ] Secrets come from a secrets manager, not committed `.env` files.
- [ ] Database backups and restore are verified.
- [ ] Mobile EAS artifacts and device smoke tests pass.
- [ ] macOS/Linux desktop installers and packaged-app smoke tests pass.
- [ ] Existing website build still passes from the repository root.
