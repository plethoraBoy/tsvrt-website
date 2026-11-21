# POS Transformation — Progress (single source of truth)

Branch: `redesign/pos-v2` · Started: 2026-11-22 · Workspace: `tsvrt-web`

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
| 1 | Complete application audit (severity-ranked, concise, then act) | DONE | Register written (`restaurant-pos/docs/audit/AUDIT_SUMMARY.md`); B-01 and all UI contrast findings fixed; backend blockers B-02…B-08 still open |
| 2 | Foundation: design tokens, contrast, component library, shell | DONE | G1: WCAG AA pairs clean (0 findings across 39 states); 390/768/1440 no horizontal overflow; clean build |
| 3 | POS workspace (layout, cart, orders, payments, calculation tests) | TODO | G2: calculation tests pass; critical E2E flow verified |
| 4 | All remaining modules page-by-page | TODO | G3 per module: no dead controls/console errors/legacy UI |
| 5 | Backend integrity, performance, accessibility, interaction polish | TODO | G4: build/lint/typecheck clean; axe results recorded |
| 6 | Final QA, regression vs baseline, REPORT.md | TODO | G5: viewport matrix + honest VERIFIED/UNTESTED report |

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
- Release blockers B-02…B-08 (security, authorization, money integrity, schema drift, config,
  tender/change) are listed with evidence and planned fixes in
  `restaurant-pos/docs/audit/AUDIT_SUMMARY.md`. They are not yet fixed; no success is claimed.

### Major
- FIXED: pre-change `typecheck` failed with 7 errors (stale props/tests and one wrong callback
  type). Root causes fixed at source; lint, typecheck and all tests now pass.
- FIXED: two genuine 1.01:1 heading failures (POS header and login hero) caused by a global
  heading-colour rule overriding dark-surface inheritance; scoped CSS restores inheritance.
- FIXED: light-theme muted/status/badge defaults failed AA on tinted surfaces; AA-safe values are
  now set in `tokens.css` and `themeBuilderStore.ts` (dark theme unchanged).
- FIXED: neutral outline badges used the theme builder's neutral text token as an opaque
  background. `tokens.css` now applies it as foreground only.
- OPEN: `/api/auth/me` may return `passwordHash`; HTTP branch scoping may be client-supplied; JWT
  dev fallbacks; payment paid-total double count; refund amount caps; three disagreeing Prisma
  schemas. Source: `documentation/PHASE0_DISCOVERY.md`.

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

- None so far. Playwright (`@playwright/test` in `tests/`) and system Chrome already existed.

## Verification log

- VERIFIED 2026-11-22: `corepack yarn dev` started Next.js (:3000) and gateway (:4000); Nest mapped
  all modules; demo login succeeded and redirected to `/en`; dashboard shell rendered; zero browser
  console errors on login and dashboard.
- VERIFIED 2026-11-22: baseline capture wrote 39 screenshots to `restaurant-pos/docs/baseline/`
  (`BASELINE.json`): consoleErrors=0, failedRequests=0, horizontalOverflow=0 for every route at
  390, 768 and 1440 px. `/ta` resolves to `/ta` with Tamil page title.
- VERIFIED 2026-11-22: `corepack yarn lint` passes with zero warnings; `corepack yarn typecheck`
  passes; full monorepo test suite passes (63 files / 284 tests) after the source/test fixes.
- VERIFIED 2026-11-22: static DOM audit (`tests/ui-audit.mjs`, 39 entries) found no unlabeled
  controls, missing input labels, duplicate IDs, heading jumps or missing image alt text.
- VERIFIED 2026-11-22: audit script now composites translucent backgrounds. Final re-audit of all
  39 states reports 0 contrast findings and 0 label findings.
- VERIFIED 2026-11-22: `corepack yarn build` completed successfully for backend, desktop, mobile,
  Next.js web and frontend bundle. Next.js compiled in 12s with 27/27 static pages generated; no
  build errors. Non-blocking warning: frontend bundle chunk >500 kB (pre-existing).
- UNTESTED: axe/Lighthouse; critical POS E2E; backend security/money fixes B-02…B-08.
