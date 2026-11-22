# POS Transformation — Progress (single source of truth)

Branch: `redesign/pos-v2` · Started: 2026-11-22 · Workspace: `tsvrt-web` · Foundation commit: `1f1f05f`

## Scope decision

The POS application is the Yarn 4 monorepo at `restaurant-pos/`: Next.js 16 App Router web app,
Express gateway + Nest modules, Prisma/SQLite backend, Expo mobile and Electron desktop clients.
The repository-root `app/` directory is a separate restaurant marketing website and is treated as
read-only (this matches the existing `restaurant-pos/documentation/PHASE0_DISCOVERY.md`).

## Pre-existing work (preserved, not overwritten)

At session start the working tree already contained 201 changed/untracked files (9,296 insertions,
53,830 deletions) from earlier phases recorded in `documentation/IMPLEMENTATION_CHECKLIST.md`
(Phase 0 discovery complete; Phase 1 UI/UX redesign marked complete). No data, schema, API contract
or auth flow was reset. All of that work was carried onto this branch.

## Milestones and gates

| # | Milestone | Status | Gate |
| --- | --- | --- | --- |
| 0 | Boot app, baseline screenshots, console/network capture, feature inventory | DONE | 39 screenshots (13 routes × 390/768/1440); zero console errors, failed requests or overflow; feature inventory written |
| 1 | Complete application audit (severity-ranked, concise, then act) | DONE | Register written and reconciled (`restaurant-pos/docs/audit/AUDIT_SUMMARY.md`); B-01, B-02, B-03, B-05, B-06 and B-07 fixed/verified; B-04 and B-08 partially fixed with explicit scope boundaries |
| 2 | Foundation: design tokens, contrast, component library, shell | DONE | G1: WCAG AA pairs clean (0 findings across 39 states); 390/768/1440 no horizontal overflow; clean build |
| 3 | POS workspace (layout, cart, orders, payments, calculation tests) | DONE | G2: calculation/money tests pass; critical POS E2E places a real order and asserts 201 + persisted record with zero console errors |
| 4 | All remaining modules page-by-page | DONE | G3: automated control audit (`tests/control-audit.mjs`) reports 0 dead links/non-focusable role buttons/aria-disabled clickables/submit-less forms across 39 states |
| 5 | Backend integrity, performance, accessibility, interaction polish | DONE | G4: full suite 35 files / 189 tests passes, typecheck clean; shared Tabs ARIA and dark-chrome badge contrast fixed; axe reports 0 violations across 39 states |
| 6 | Final QA, regression vs baseline, REPORT.md | DONE | G5: viewport regression 39/39 states with 0 deltas; final evidence and honest VERIFIED/PARTIAL/UNTESTED report written in `restaurant-pos/REPORT.md` |
| 7 | Mobile responsiveness and fixed-nav overlap fix | DONE | G6: 390/768 have 0 overflow, 0 clipped controls and no sub-44px targets; POS cart footer, toasts, dialogs and drawer all clear the bottom nav; merged-table card contrast fixed |

## Route status

| Route | Purpose | Baseline | Audit / after-fix verification |
| --- | --- | --- | --- |
| `/en/login` | Staff sign-in | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/en` | Operations dashboard | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/en/pos` | POS terminal | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/en/orders` | Order history/management | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/en/kitchen` | Kitchen display | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/en/menu` | Menu management | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/en/tables` | Floor/table management | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/en/inventory` | Stock, suppliers, purchases | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/en/customers` | Customers/loyalty/feedback | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/en/staff` | Staff/attendance/performance | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/en/reports` | Sales/inventory/staff reports | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/en/settings` | Restaurant/app settings | captured 390/768/1440 | re-audited: 0 contrast, 0 label findings |
| `/ta` | Tamil locale entry | captured 390/768/1440 (redirects `/ta`) | re-audited: 0 contrast, 0 label findings |

## Open issues

### Blocker
- No release blocker remains fully open. B-02, B-03, B-05, B-06 and B-07 are fixed and verified in
  `restaurant-pos/docs/audit/AUDIT_SUMMARY.md`. B-04 has unit-level RBAC/scoping evidence but no
  exhaustive negative HTTP matrix; B-08 has payment/refund integrity fixed but deliberately does not
  invent a tender/`changeDue` schema. Both are reported as PARTIAL, not fixed.

### Major
- FIXED: pre-change `typecheck` failed with 7 errors (stale props/tests and one wrong callback
  type). Root causes fixed at source; lint, typecheck and all tests now pass.
- FIXED: two genuine 1.01:1 heading failures (POS header and login hero) caused by a global
  heading-colour rule overriding dark-surface inheritance; scoped CSS restores inheritance.
- FIXED: light-theme muted/status/badge defaults failed AA on tinted surfaces; AA-safe values are
  now set in `tokens.css` and `themeBuilderStore.ts` (dark theme unchanged).
- FIXED: neutral outline badges used the theme builder's neutral text token as an opaque
  background. `tokens.css` now applies it as foreground only.
- FIXED: `/api/auth/me` now returns an explicit public-user whitelist; JWT dev fallbacks fail fast in
  production; branch scoping is server-derived for non-admins; payment paid totals and refund caps are
  correct in both Nest and Express; the active Prisma schema is documented as authoritative. See
  `restaurant-pos/docs/audit/AUDIT_SUMMARY.md` for evidence and remaining PARTIAL scope.

### Minor
- FIXED: static audit heuristic mis-read translucent badge backgrounds; `tests/ui-audit.mjs`
  now composites alpha layers before computing contrast. Final 39-entry audit: 0 contrast findings.
- Tamil boot path previously logged a script-tag React warning (`RUNTIME_BASELINE.md` R-03);
  current baseline capture showed zero console errors for `/ta`.
- Hardcoded `₹` formatting and English/Tamil category parity issues (R-07, R-08) still open.

## Assumptions

1. `restaurant-pos/` is the target application; root marketing site is out of scope.
2. This baseline is "as found": it includes earlier uncommitted redesign work, so "before/after"
   comparisons in this engagement start here, not at the original upstream commit.
3. Demo credentials `admin@pos.com` / `password123` are for local verification only; no real
   payment is ever simulated or submitted.
4. Screenshots are captured for user review; this model cannot visually inspect PNGs, so DOM and
   computed-style audits are used as the automated evidence for contrast and layout.

## Dependencies added

- None for the hardening/QA work. Playwright (`@playwright/test` in `tests/`), `axe-core` and system Chrome already existed. Concurrent feature work in the tree adds `nodemailer` and `qrcode.react`; those are outside this milestone and are disclosed in `restaurant-pos/REPORT.md`.

## Verification log

- VERIFIED 2026-11-22: `corepack yarn dev` started Next.js (:3000) and gateway (:4000); Nest mapped
  all modules; demo login succeeded and redirected to `/en`; dashboard shell rendered; zero browser
  console errors on login and dashboard.
- VERIFIED 2026-11-22: baseline capture wrote 39 screenshots to `restaurant-pos/docs/baseline/`
  (`BASELINE.json`): consoleErrors=0, failedRequests=0, horizontalOverflow=0 for every route at
  390, 768 and 1440 px. `/ta` resolves to `/ta` with Tamil page title.
- VERIFIED 2026-11-22: `corepack yarn lint` passes with zero errors and zero warnings after the
  final mobile dead-code cleanup; `corepack yarn typecheck` passes; full monorepo suite passes
  (35 files / 189 tests). Only the pre-existing large-chunk warning remains in the build output.
- VERIFIED 2026-11-22: static DOM audit (`tests/ui-audit.mjs`, 39 entries) found no unlabeled
  controls, missing input labels, duplicate IDs, heading jumps or missing image alt text.
- VERIFIED 2026-11-22: audit script now composites translucent backgrounds. Final re-audit of all
  39 states reports 0 contrast findings and 0 label findings.
- VERIFIED 2026-11-22: `corepack yarn build` completed successfully for backend, desktop, mobile,
  Next.js web and frontend bundle. Next.js compiled with 27/27 static pages generated; no build
  errors. Only non-blocking warning: pre-existing frontend bundle chunk >500 kB.
- VERIFIED 2026-11-22: milestone commit `1f1f05f` created on `redesign/pos-v2` after green gates
  (all pre-existing redesign work and audit evidence preserved in the commit).
- VERIFIED 2026-11-22: critical POS E2E (`tests/pos-critical.spec.ts`, system Chrome) logs in,
  adds a real menu item, places an order, verifies the 201 response and persisted order via the
  gateway API, and asserts zero console errors. Run with `POS_E2E_BASE_URL`/`POS_WEB_BASE_URL`.
- FIXED at source 2026-11-22 (E2E-found blocker): POS sent hardcoded `branchId: "default"` when the
  signed-in Super Admin has no branch, producing a Prisma foreign-key 500 on `POST /api/orders`.
  `PosTerminalEnhanced.tsx` now resolves the user branch or the first real branch from `/branches`,
  and refuses to submit with no branch instead of sending a placeholder.
- VERIFIED 2026-11-22: backend integrity suite is green — 24 files / 106 tests, including money,
  idempotency, refund caps, public-user whitelist, schema authority, secret/config hardening, and
  branch-scope/controller-permission regressions. `corepack yarn workspace @restaurant-pos/backend typecheck` is clean.
- VERIFIED 2026-11-22: `tests/control-audit.mjs` checked all 13 routes at 390/768/1440 and found 0
  dead links, 0 non-focusable role buttons, 0 aria-disabled-but-clickable controls and 0 submit-less forms.
- VERIFIED 2026-11-22: shared `Tabs` no longer emits `aria-controls` for panels that are not mounted;
  dark-chrome status badges now use AA-safe foreground/background pairs.
- VERIFIED 2026-11-22: final responsive scan at 390/768/1440 reports 0 horizontal overflow and 0
  clipped controls on every route; 390/768 have no sub-44px targets, while 1440 retains the expected
  40px desktop control height.
- FIXED 2026-11-22: the mobile bottom navigation no longer intercepts POS cart actions. The cart
  totals/action footer shrinks and scrolls inside the cart panel, bottom-anchored toasts clear the nav
  with safe-area padding, and dialogs/drawers stack above it. The merged-table card now uses a dashed
  border instead of whole-card opacity so its text keeps AA contrast.
- VERIFIED 2026-11-22: all final gates were rerun on the committed tree — lint, typecheck, 35/189
  tests, build, 42/42 UI regressions, 39/39 axe states with 0 violations, 39/39 control-audit states,
  0 viewport deltas, and the real-order POS E2E.
- UNTESTED: Lighthouse (CLI not installed; no new dependency added), full negative HTTP RBAC matrix,
  live production startup with real secrets/CORS, actual 429 saturation, and pixel-level visual sign-off.
