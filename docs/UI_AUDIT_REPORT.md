# SKYVIEW POS â€” UI audit report

Branch: `repair/fork-hardening`.<br>
Scope: all 164 catalogued screens, shared layout, forms, tables, modals and navigation surfaces.<br>
Baseline: read-only inspection before Phase 2 remediation. The executed gate evidence below supersedes the original PENDING placeholders. Final visual pass/fail evidence belongs in `VISUAL_QA_REPORT.md`, `RESPONSIVE_AUDIT.md` and `AUTOMATED_TEST_REPORT.md`.

## Baseline findings (pre-remediation, historical)

### 1. Navigation coverage was not literal

`apps/web/src/config/navigation.ts` contained 58 entries across 13 sections, while the user's enterprise list contains 164 named surfaces. Many subdivisions were reachable only as hash links into a larger page, and 45 named items had no surface at all. The catalog now records every item with an explicit route/surface/permission; the registry is catalog-driven.

### 2. Hash-only deep links were not independent pages

Items such as `ingredientManagement`, `supplierManagement`, `batchManagement`, `foodPreparationTiming`, `backgroundJobs`, `failedJobRecovery` and integration provider rows pointed at anchors of existing pages. They are now classified as `existing` surfaces with a real base page and a preserved hash, or as new backend-backed report/resource pages where no real feature existed.

### 3. Navigation label keys and i18n parity were incomplete for the 164-item list

Only the legacy 58-entry key set existed in `packages/shared/src/locales/en.json` and `ta.json`. Every new `nav.<key>` and group label was added to both catalogs and verified by `bun i18n:audit`; data-only label keys are not caught by the static `t()` usage audit, so the coverage test checks them directly.

### 4. Theme nav preferences covered only 38 keys

`BUILTIN_NAV_KEYS` in `themeBuilderStore.ts` contained 38 entries. It now spreads `ENTERPRISE_NAV_KEYS` from the shared catalog so visibility, ordering and label preferences persist for all 164 screens.

### 5. Mobile bottom navigation must remain compact

`mobilePrimaryNavIds` pins four entries (`dashboard`, `pos`, `orders`, `kitchen`); the remaining items belong in the drawer/More surface. Adding all 164 items to the bottom bar would break the layout at 320â€“430px. The catalog-driven registry keeps the four pins unchanged.

### 6. Legacy SPA shell remains a separate navigation model

`frontend/src/components/layout/AppLayout.tsx` contains 11 hardcoded links. It is not the current Next.js web app and must not become a second source of truth. Phase 2 scope is the `/apps/web` shell; the legacy shell is recorded as a maintenance hazard.

### 7. Theme Designer token consumption gaps

Several stored theme tokens were written but not consumed by real CSS (`--theme-dropdown-bg`, `--theme-select-radius`, `--theme-table-radius`, `--theme-toast-animation`, among others). A setting that changes only the preview is not acceptable. Automated emitted-token hygiene is now covered in `THEME_DESIGNER_TEST_REPORT.md`; `THEME_DESIGNER_AUDIT.md` remains the baseline finding record.

### 8. System-administration screens were partially absent or script-only

`Device Management`, `Desktop App Management`, `Website Management`, `Database Management`, `Backup & Recovery`, `Error Monitoring`, `Security Center` and `Data Retention` had either no UI or only a developer/CLI surface. The new `system` surfaces read real runtime/database/config state from the frozen enterprise system endpoint; no raw credentials, connection strings or secret values are rendered.

## UI acceptance rules for Phase 2

1. Every catalog item has a reachable route and a real data source; hash links point to a real base page.
2. Resource forms are generated from catalog field schemas and validate required, select, number, currency, date, boolean and JSON fields.
3. Tables use one horizontal-scroll container and preserve readable row heights from 320px upward.
4. Dialogs have a max height and scroll internally; destructive actions require confirmation.
5. Empty states are honest and explain how to create the first record; no sample or fake rows.
6. All interactive controls expose stable `data-testid` attributes.
7. Light/dark styling comes from global tokens only; no component-local theme state.
8. Toast settings remain inside Feedback Components; there is no separate Toast Builder.
9. `/theme-designer` is the sole theme route; `/theme-builder` is a compatibility redirect.
10. Browser/DOM and computed-style evidence, not visual assumption, determines pass status.

## Executed results (Phase 2 gate evidence)

| # | Acceptance area | Executed evidence | Result |
|---:|---|---|---|
| 1 | Catalog and routes | `bun run test:enterprise:coverage`: 164 entries across 13 uniquely ordered sections; frozen 68 existing / 1 action / 39 resource / 46 report / 10 system surface counts; unique keys and route uniqueness with an explicit allowlist. Responsive manifest: 163 navigable catalog entries (the action has no URL) collapsed into 158 unique routes, including 95 new enterprise routes. | PASS |
| 2 | Locale and description parity | Coverage test asserts every `nav.<key>`, section label and required `enterprise.common.*` key exists in `en` and `ta`. Direct locale-catalog check: both `en.json` and `ta.json` contain all 164 `enterprise.descriptions.<key>` values; the single unmatched `define()` entry is the internal `themeProfiles` key, not a navigation item. `bun i18n:audit` passed (2406 keys matched, 752 static web keys, 22 dynamic namespaces). | PASS |
| 3 | Real page files and backend surfaces | Coverage test asserts every non-action catalog surface resolves to a real web page file (including hash base pages), backend enterprise module files exist, and shared catalog keys exactly match backend registry keys (164 nav keys plus internal `themeProfiles`). | PASS |
| 4 | Enterprise workspaces and data source | `EnterpriseResourceWorkspace`, `EnterpriseResourceForm`, `EnterpriseReportWorkspace`, `EnterpriseSystemWorkspace`, `EnterprisePageShell` and `EnterpriseFilters` under `src/components/enterprise`; automated tests `resourceWorkspace.test.tsx` (7), `reportWorkspace.test.tsx` (3), `systemWorkspace.test.tsx` (2) passed. Resources use persisted `EnterpriseRecord`, reports use real persisted aggregates, system pages use frozen runtime/DB state. No fake rows or placeholder pages; UI empty states derive from persisted data only. | PASS (automated) |
| 5 | Permission parity | Coverage test: every unique catalog permission except the reserved `superadmin` role sentinel exists in both shared and backend permission graphs. Data-integrity audit known-key set includes documented `LEGACY_PERMISSION_MAP` aliases; global superadmin/owner users with blank `branchId` are informational by design (0 unexpected). | PASS |
| 6 | Theme route and controls | `/theme-designer` is canonical; `/theme-builder` is redirect-only. Toast authoring stays in Feedback Components; `useThemeModeAuthority()` is the sole light/dark/system authority. 9 theme test files / 58 theme tests passed in the web suite. Details in `THEME_DESIGNER_TEST_REPORT.md`. | PASS (automated) |
| 7 | Design system | `bun design:audit`: web design-system audit passed (2 source roots). | PASS |
| 8 | Security/dependency gate | `bun security:audit`: no audit suggestions. | PASS |
| 9 | Builds | `bun run build:web` exit 0 (Next.js 16.4.6 production build, 265 static pages); `bun run build:backend` exit 0 (dist assets emitted). | PASS |
| 10 | Root suite | `bun run test` exit 0; web suite 65 files / 318 tests passed, frontend suite 4 files / 8 tests passed. Lint and typecheck passed (one known non-blocking mobile unused-variable warning). | PASS |

## Visual and responsive status

| Item | Status | Evidence / next step |
|---|---|---|
| Responsive fixture manifest | EXECUTED (manifest only) | 163 navigable items, 17 required widths (320â€“2560), 4 theme/sidebar states, en+ta; 632 fixtures / 21,488 viewport fixtures. Recorded in `RESPONSIVE_AUDIT.md` and the Phase 2 log. |
| Manifest execution flags | HONEST / NOT VISUAL | `execution.executed: false`, `execution.status: PENDING_EXECUTION`, `execution.visualPass: null` in the recorded manifest. |
| Full browser mechanical sweep | RUNNING SEPARATELY | A separate mechanical sweep is in progress; no result or visual assertion is recorded in this report. `--execute` mode collects metrics only and still leaves `visualPass: null`. |
| Human visual review of alignment, clipping, grids, modals, tables, forms, POS, dashboard and Theme Designer | NOT COMPLETE | `VISUAL_QA_REPORT.md` review log remains pending; no visual pass is claimed. |
| Overall visual status | NOT PASSED / NOT CLAIMED | `visualPass` stays `null` until recorded human review. |

## Residual limitations

- This report relies on executed static, contract and automated test evidence. It
  does **not** claim control-by-control human interaction testing or a completed
  visual approval.
- The responsive manifest is deterministic fixture generation; browser
  mechanical results and human review are tracked separately in
  `VISUAL_QA_REPORT.md` and `RESPONSIVE_AUDIT.md`.
- Automated coverage proves routing, file existence, registry parity and locale
  key presence; it does not by itself prove the business correctness of every
  workflow, nor a token-by-token CSS consumer review (see
  `THEME_DESIGNER_AUDIT.md`).
- The Workflow E2E entry in the Phase 2 log is skipped (1 skipped test), so it is
  not used as a pass signal here.
- No production deployment or live-data mutation was performed. Empty states and
  reports derive from persisted data only; no sample or fake rows are used.

