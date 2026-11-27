# SKYVIEW POS â€” Implementation Tracker (fork hardening)

Branch: `repair/fork-hardening` @ `463f721` plus final verified integration commit
Base: `origin/main` `30aeb48`
Lead: orchestrator (this session)
Status: final local verification passed; no push/deploy performed

## Ownership matrix (no shared-file writes across agents)

| Agent | Owns (write) | Must not touch |
|---|---|---|
| A â€” Theme & Component Studio | `apps/web/src/app/[locale]/(app)/theme-designer/**`, `apps/web/src/app/[locale]/(app)/theme-builder/**`, `apps/web/src/components/settings/Theme*`, `apps/web/src/components/layout/ThemeBuilderDrawer.tsx`, `apps/web/src/store/theme*.ts`, `apps/web/src/lib/theme/**`, `packages/shared/src/theme/**` (if present) | All other web app files, backend, mobile |
| B â€” Backend / DB / Security | `backend/src/**`, `backend/prisma/**`, `backend/tests/**`, `packages/validation/src/index.ts` | Web, mobile, desktop |
| C â€” Mobile / Android | `apps/mobile/**` | Web, backend, desktop |
| D â€” Web CRUD / Audit / Dashboard | `apps/web/src/app/**` except theme/new module pages, `apps/web/src/components/**` except Theme*/new module components, `apps/web/src/config/navigation.ts`, existing web tests | Theme/new module files, locale JSON, backend, mobile |
| E â€” Automation/Integrations Backend | New `backend/src/**` automation/integration files, `backend/prisma/**`, new backend tests | Web, mobile, desktop, docs |
| F â€” Automation/Integrations Web | `apps/web/src/app/[locale]/(app)/automation/**`, `.../integrations/**`, `apps/web/src/components/automation/**`, `.../integrations/**`, matching new tests | Navigation, locales, existing web files, backend |
| Lead | `docs/**`, `.github/**`, root `.gitignore`, `restaurant-pos/scripts/**`, `restaurant-pos/documentation/**`, locale JSON, `apps/desktop/**`, integration, commits, validation | â€” |

## Contracts frozen before implementation
- Auth response: `{ accessToken, refreshToken, user: { id, email, role, permissions[] } }`
- Permission response: `string[]` permission keys from Role Management (backend authoritative)
- Payment idempotency: `Idempotency-Key` header (UUID), replay returns original response
- Money: backend is authoritative; client minor-unit values are advisory only
- Theme config versioned: `{ version: 1, global: {...}, components: { button, card, input, table, badge, modal, toast, navigation, pos } }`
- Audit event: `{ id, actorId, module, action, recordId, before, after, status, createdAt }`

## Task register

| ID | Workstream | Task | Status | Evidence |
|---|---|---|---|---|
| T-01 | Theme | Unify theme-builder + theme-designer into one workspace at `/theme-designer` | Code complete (Agent A) | `/theme-builder` redirects; 36 targeted theme tests pass |
| T-02 | Theme | Separate General Theme Settings from Component Settings; no cross-component properties | Code complete (Agent A) | `ThemeBuilder` global-only; tests assert absence of component fields |
| T-03 | Theme | Independent component tokens (button/card/input/table/badge/modal/toast) + light/dark | Code complete (Agent A) | `themeComponentTokens` tests pass; dead tokens aliased |
| T-04 | Theme | Expand component registry from real shared components; toast stays in Feedback | Code complete (Agent A) | Toast tones in Feedback; missing variants shown as unavailable |
| T-05 | Backend | Server-authoritative order pricing (POS-001) | Already present at `463f721` | `orders.service.ts:103-110,138-152` verified by lead |
| T-06 | Backend | Payment idempotency + overpayment cap (POS-003/004) | Already present at `463f721` | `payments.service.ts:52,72-74,88` |
| T-07 | Backend | Order by-ID branch access (POS-005) | Already present at `463f721` | `assertOrderAccess()` `orders.service.ts:91-100` |
| T-08 | Backend | Order status state machine + paid-cancel rule (POS-008) | Already present at `463f721` | `orders.service.ts:55-63,342-348` |
| T-09 | Backend | Invoice tax from persisted order breakdown (POS-009) | Verified locally | Baseline behavior preserved; backend integration suite pass |
| T-10 | Backend | Socket CORS array (A11/A12) | Already present at `463f721` | `gateway.ts:28` |
| T-10b | Backend | Remove query-string JWT acceptance | Verified locally (Agent B) | `socket-auth.test.ts`; final backend suite 35 files / 199 tests pass |
| T-11 | Mobile | APK startup crash root cause + fix | Verified locally (Agent C) | Debug/release APKs built; `apksigner verify` pass; device launch unavailable |
| T-12 | Mobile | Login screen completeness + NativeWind consistency | Verified locally (Agent C) | 18 files / 65 mobile tests pass |
| T-13 | Mobile | Dynamic RBAC bottom navigation from backend permissions | Verified locally (Agent C) | `accessRbac.test.ts`, `branchScope.test.ts` |
| T-14 | Web | Reusable ConfirmationDialog wired to destructive actions | Verified locally (Agent D) | Unit coverage for refund, held draft, POS clear; full web suite 56/280 pass; live delete QA passed |
| T-15 | Web | Audit dashboard cards + module-specific audit views | Verified locally (Agent D) | Live audit rows, filters, CSV, `?module=` deep links |
| T-16 | Web | Dashboard clickable module cards w/ permission gating | Verified locally (Agent D) | Dashboard tests + browser QA |
| T-17 | QA | Full regression (typecheck/lint/test/build) after integration | Pass | Root typecheck pass; lint 0 errors/1 warning; 141 files / 681 tests; web/backend/desktop builds pass |
| T-18 | Backend | BE-01 default password, BE-03/04/05/18 branch scope, BE-06 validation, BE-10/13 hardening | Verified locally (Agent B) | Idempotency UUID enforcement, staff branch pinning, legacy API allowlists; final backend suite 35 files / 199 tests pass |
| T-18b | Backend/Ops | Backup script honors `POSTGRES_URL`; no DB password in argv | Verified locally (lead) | `scripts/backup-db.mjs`; `node --check` + SQLite backup pass |
| T-19 | DevOps | CI workflow, env docs, backup credential hygiene | Verified locally | `.github/workflows/ci.yml`, `documentation/DEPLOYMENT_READINESS.md`, `scripts/backup-db.mjs`; `bun security:audit` clean |
| T-20 | Desktop | Kill orphaned bundled Next child on startup failure; recover stale `SYNCING` queue entries | Verified locally | `apps/desktop/src/main/web-loader.ts`, `src/offline/queue.ts`; desktop 36/36 tests + typecheck pass, including new web-loader cleanup test |
| T-21 | Theme | Strict theme import validation; single light/dark authority; drawer class styling; toast token aliases; OS theme subscription | Verified locally (Agent A) | `validateThemeBuilderImport`, `useThemeModeAuthority`, drawer utility classes, `useSyncExternalStore` OS subscription; 37 targeted theme tests pass; web typecheck pass |
| T-22 | Web | One nav registry; superadmin admin links; navigation preferences applied to shell; real notification center + rich search wired | Verified locally (Agent D) | 13 nav sections; `design` search returns Theme Designer; real notification center opens; web suite pass |
| T-23 | Web | Locale switch via Next router; reachable table-position mutation | Verified locally (Agent D) | Locale switcher and floor editor tests; i18n audit pass |
| T-24 | Automation | Additive backend rules/runs/approvals/scheduled-tasks APIs, RBAC, audit and tests | Verified locally (Agent E) | 9 migrations; backend 35 files / 199 tests; live API 200s |
| T-25 | Integrations | Additive backend status/connections/logs/webhooks APIs and real web workspace | Verified locally (Agents E/F) | Explicit DI fix; 23 new web tests; live API 200s; 11 deep-link tabs verified |

## Baseline (already verified at 463f721)
- `bun run typecheck` pass, `bun run lint` pass, `bun run test` 559/559 pass, `bun run build:web` pass (71 pages)
- Live: web `http://localhost:3000`, backend `http://localhost:4000`
- Real POS order created through UI: `ORD-20261123-044431494-NUVNK` (â‚¹336)

## Final verification
- `bun run typecheck` pass; `bun run lint` 0 errors / 1 known warning; `bun run test` 141 files / 681 tests pass across 13 suites
- `bun run build:web` pass (75 pages); `bun run build:backend` pass; desktop main/preload and unpacked Windows package built
- APKs rebuilt; release `apksigner verify` pass and hash recorded in `docs/FINAL_QA_REPORT.md`
- `bun security:audit`, `bun design:audit`, `bun i18n:audit`, `prisma migrate status`, `test:workflow`, viewport regression and live API checks all pass
- 19 Automation/Integrations deep-link tabs and 39 responsive states verified in browser
- Final local commit on `repair/fork-hardening`; no push, deploy or live schema mutation performed

