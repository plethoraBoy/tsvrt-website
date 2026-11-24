# Skyview POS — Native Mobile (Expo SDK 58)

A real React Native + Expo Router application for Android and iOS. It is **not** a WebView: every
screen is rendered with native React Native views and consumes the shared workspace packages
(`@restaurant-pos/types`, `validation`, `business-logic`, `shared`, `configuration`, `api-client`)
without modifying them.

## Prerequisites

- Node `^22.13.0 || ^24.3.0` (SDK 58 requirement)
- Yarn 4.18.1 (the repository declares `packageManager: yarn@4.18.1`)
- Android Studio / Xcode for local simulators, or an EAS account for cloud builds
- Expo CLI ships with the project; EAS is invoked on demand via `yarn dlx eas-cli`

Install from the `restaurant-pos` workspace root:

```bash
yarn install
```

## Configure the API URL (optional override)

The app automatically finds the backend on the phone's current network and re-discovers it after a
WiFi/network change. Native devices cannot use the web app's relative `/api` base URL, so set an
absolute override only for a fixed or deployed backend. Copy `.env.example` to `.env` inside this
directory when needed:

```dotenv
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:4000/api
```

Useful values:

| Target | URL |
| --- | --- |
| Android emulator | `http://10.0.2.2:4000/api` |
| iOS simulator | `http://localhost:4000/api` |
| Physical device | `http://<host-machine-ip>:4000/api` |
| Deployed backend | `https://skyview-all-api.onrender.com/api` |

## Run locally

From `restaurant-pos/apps/mobile`:

```bash
yarn start       # Expo dev server
yarn android     # Android emulator/device
yarn ios         # iOS simulator (macOS only)
yarn web         # Metro web target (optional)
```

Expo Go works for most screens, but push notifications and a production-like native build require
the development client produced by EAS.

## Builds (EAS)

Initialize EAS once from this directory:

```bash
yarn dlx eas-cli init
yarn dlx eas-cli secret:create --scope project --name EXPO_PUBLIC_API_BASE_URL --value https://skyview-all-api.onrender.com/api
```

Then use the provided scripts:

```bash
yarn build:development   # development client (simulator builds included)
yarn build:preview       # internal APK (Android) + IPA (iOS)
yarn build:production    # store-ready AAB + IPA
```

Generate a directly installable Android APK (preview/internal distribution):

```bash
yarn dlx eas-cli build -p android --profile preview --output ./build-preview.apk
```

Generate a Play Store AAB:

```bash
yarn dlx eas-cli build -p android --profile production --output ./build-production.aab
```

Generate an iOS IPA for TestFlight (macOS not required; EAS builds in the cloud):

```bash
yarn dlx eas-cli build -p ios --profile production --output ./build-production.ipa
```

Submit the production build:

```bash
yarn dlx eas-cli submit -p android --profile production
yarn dlx eas-cli submit -p ios --profile production
```

## Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `start` | `expo start` | Dev server |
| `android` | `expo start --android` | Launch Android |
| `ios` | `expo start --ios` | Launch iOS |
| `web` | `expo start --web` | Optional Metro web |
| `typecheck` | `tsc --noEmit` | TypeScript check |
| `lint` | `expo lint` | ESLint |
| `doctor` | `expo-doctor` | SDK/dependency diagnostics |
| `build:development` | `eas build --profile development --platform all` | Dev client |
| `build:preview` | `eas build --profile preview --platform all` | Internal build |
| `build:production` | `eas build --profile production --platform all` | Store build |

Run `yarn typecheck`, `yarn lint`, and `yarn doctor` before submitting a build.

## Feature map

- **Dashboard** — live sales, orders, pending/completed, low stock, best sellers, recent transactions
- **POS** — searchable menu, categories, variants, add-ons, tables, order types, cart with shared
  GST/total calculation, validation and idempotent order placement
- **Orders / order detail** — status filters, offline-created orders, status updates, payment capture
  with shared validation and idempotency, payment history
- **Kitchen** — station-filtered tickets, elapsed timers, status progression
- **Menu / tables / customers / inventory / staff** — browsing, management, lookup and adjustments
- **Notifications** — local push registration plus an in-app notification center
- **Offline** — cart, preferences, tokens, orders and the mutation queue persist via
  `expo-secure-store` and the SQLite-backed `expo-sqlite/kv-store`. Offline mutations are queued with
  shared `createOfflineOperation` + `createUuid`, then replayed with their original idempotency keys.
- **Sync status** — online/offline banner, pending counts, retry limits from shared `SYNC_CONFIG`
- **Settings** — appearance (`Light` / `Dark` / `System`), language (`English` / `Tamil`), branch,
  API URL, queue inspector, sign out

## Theme and locale

Appearance values come from shared `APPEARANCE_MODES` (`light`, `dark`, `system`) and are displayed
with the shared `appearance.*` English labels (`Light`, `Dark`, `System`). Language values come from
shared `LOCALES` (`en`, `ta`) and are displayed as exactly `English` / `Tamil`; all translated copy
is loaded from the shared `en.json` / `ta.json` locale objects.

Tailwind token names in `tailwind.config.js` mirror `DESIGN_TOKENS` from
`@restaurant-pos/configuration`. NativeWind 4.2.7 (stable, Tailwind CSS 3) is wired through
`babel-preset-expo`, `nativewind/babel`, `nativewind/metro` and `global.css` imported by the root
layout. Runtime light/dark colors are supplied by `src/lib/theme.ts` so Android and iOS styles stay
valid on both themes.

## Platform notes

- Android `7+`, iOS `16.4+`; `userInterfaceStyle: "automatic"` lets System mode follow the OS.
  Android's root native theme is fixed at build time; runtime switching updates all in-app surfaces.
- Push notifications are registered at bootstrap and are best-effort; failures never block POS flows.
- `android/` and `ios/` directories are intentionally not committed. They are generated by EAS/CNG.
