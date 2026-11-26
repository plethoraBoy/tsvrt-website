# Mobile rebuild progress log

Autonomous run — no approval gates. Commands are executed continuously and
results are appended here.

## Phase 0 — Project inspection

- [x] Created branch `feat/native-pos-rebuild` from `main`.
- [x] Confirmed clean working tree before changes.
- [x] Recorded installed package versions from `apps/mobile/package.json`.
- [x] Baseline typecheck: PASS.
- [x] Baseline lint: PASS.
- [x] Baseline tests: PASS, 27 files / 167 tests.
- [x] Baseline expo-doctor: PASS, 20/20 checks.
- [x] Baseline Metro bundle export: PASS, Android Hermes bundle ~6.6MB.
- [x] Launched read-only exploration of web features and mobile UI replacement map.

## Phase 1 — Audit and design direction

- [x] Updated `docs/mobile-architecture-audit.md` with autonomous execution mode,
      current baseline, and the full existing-UI replacement plan.
- [x] Created `docs/mobile-design-direction.md` — Night Service concept, full
      colour/type/spacing/radius/elevation/icon/component/motion system, and
      phone/tablet layouts for every required screen.

## Phase 2 — Native design system

- [x] Rewrote `tailwind.config.js`, `global.css`, `src/theme/tokens.ts` and
      `src/theme/vars.ts` with the Night Service palette, type scale, radii and
      elevation.
- [x] Rebuilt `Button`, `Input`, `AppShell`, `EmptyState`, `ProductCard`,
      `CartItemRow`, `SearchBar`, `Toast`, `BottomSheet` and `AppErrorBoundary`
      on the new visual language; icon colours use the literal-value helper.
- [x] Removed 13 legacy screens and 6 legacy component files so NativeWind is
      the only styling system for shipped screens.
- [x] Updated source-level tests for the new tokens and removed legacy files.
- [x] Typecheck PASS, lint PASS, tests PASS (27 files / 171 tests).

## Phase 3 — Navigation and screen rebuild

- [ ] Rebuild screens one at a time and delete old UI code.

## Phase 4 — Reactive state management

- [ ] Review Zustand/Query usage and add logic tests.

## Phase 5 — Offline and synchronization

- [ ] Verify backend-supported offline behavior only.

## Phase 6 — Realtime

- [ ] Reuse existing realtime mechanisms or document BLOCKED.

## Phase 7 — Final verification

- [ ] Run full verification, compare to baseline, remove dead code, final report.
