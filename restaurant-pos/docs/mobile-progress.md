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

- [ ] Align NativeWind tokens and themes with design direction.
- [ ] Rebuild reusable components with the new visual language.
- [ ] Verify typecheck, lint and bundle export.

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
