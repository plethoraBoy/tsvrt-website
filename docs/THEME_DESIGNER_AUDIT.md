# SKYVIEW POS — Theme Designer audit (post-remediation)

Branch: `repair/fork-hardening`.<br>
Scope: `/theme-designer`, theme store, token architecture, component registry, presets, import/export, persistence, light/dark authority, shared profile transport and Component Preview Studio.<br>
Basis: read-only inspection of the implemented source and the raw `docs/PHASE2_VERIFICATION_LOG.md` output. No build, test run, browser session, pixel comparison or human control-by-control interaction was performed for this audit. `docs/THEME_DESIGNER_TEST_REPORT.md` was read only; it remains owned by Agent 05 and was not edited.

## Verdict after remediation

The Theme Designer is **substantially remediated for the implemented scope**. The unified workspace, single mode authority, expanded global token authoring, real shared-component preview, component override isolation, strict versioned portability, preset/saved-theme identity CRUD, confirmation dialogs and allowlisted shared-profile client contract are present and covered by automated tests. The available evidence is **9 theme test files / 58 tests passed**, plus passing coverage, i18n, design and verification gates in the raw Phase 2 log.

This is **not** a pixel/visual review or a human control-by-control sign-off. The claims below are limited to source inspection and automated DOM/state assertions. Three evidence-backed caveats remain:

- The runtime mode authority is centralized, but the pre-hydration script can still let an explicit stored builder `appearance` win over the authoritative `theme` key on first paint. The boot script is not directly covered by the 58 tests.
- The shared-profile client contract and allowlisted backend resource exist, but the 7 profile tests mock transport; a real backend round trip is not proven. The frontend payload shape and backend `themeProfilePayloadSchema` currently diverge (see finding 3).
- The starred startup default is resolved in code, but no dedicated test in the 9-file suite proves a fresh startup applies a starred saved theme.

`/theme-designer` is the canonical route. `/theme-builder` is a compatibility redirect only. Toast settings remain inside Feedback Components; there is no separate Toast Builder. `useThemeModeAuthority()` in `restaurant-pos/apps/web/src/store/themeStore.ts` is the single light/dark/system authority and returns `{ preference, resolvedMode, setPreference, applyPreference }`. A deterministic local fallback remains for user preference and offline/failed shared-profile requests.

## Evidence table

| Area | Implementation evidence | Automated / log evidence | Assessment |
|---|---|---|---|
| Unified workspace and routes | `restaurant-pos/apps/web/src/app/[locale]/(app)/theme-designer/page.tsx` renders `ThemeBuilder`, `ThemeDesignerStudio`, `ThemeBuilderResponsivePreview`, `ThemePresetLibrary` and `ThemeBuilderDrawer`. `theme-builder/page.tsx` only redirects to `/${locale}/theme-designer`. `packages/shared/src/enterpriseCatalog.ts` maps `themeAppearance` to `/theme-designer`. | `apps/web/tests/settings/themeWorkspaces.test.tsx` renders the unified page; `apps/web/tests/layout/appLayout.test.tsx` asserts one `/theme-designer` nav entry and no `nav.themeBuilder` link. Canonical/alias fact preserved. | FIXED |
| Single light/dark/system authority | `themeStore.ts` exposes `THEME_MODES`, `readThemePreference()`, `resolveTheme()`, `applyTheme()` and `useThemeModeAuthority()`. `ThemeSwitcher.tsx`, `ThemeToggle.tsx`, `ThemeBuilder.tsx` and `Providers.tsx` consume the hook. Builder commits derive `config.appearance` from the authoritative store; `applyThemeBuilder()` no longer writes `data-theme` and marks `data-builder-appearance="delegated-to-theme-store"`. | `tests/theme/themeModeAuthority.test.tsx` (4 tests) covers authority, preset/saved-theme routing, no runtime `data-theme` overwrite and reset; `tests/settings/themeBuilder.test.tsx` (10 tests) covers conflict hydration, delegation and OS following. | FIXED at runtime; first-paint caveat in finding 1. |
| Global token authoring and consumption | `ThemeBuilder.tsx` adds expandable groups for all color families, typography, spacing/layout, global design tokens, accessibility, navigation and custom sections. `themeBuilderStore.ts` bridges emitted settings to consumed variables via `consumedTokenAliases()`; `packages/ui/src/styles/tokens.css` consumes `--dropdown-background`, `--select-radius`, `--table-radius`, `--textarea-min-height`, `--tooltip-radius`, `--toast-animation`, `--font-size-caption`, `--theme-section-radius`, `--theme-sidebar-shadow` and `--theme-control-min-hit-area`. | `tests/theme/themeTokenGroups.test.ts` (4 tests) checks group scoping, propagation into consumed CSS variables and removal of the baseline dead writes; `tests/settings/themeBuilder.test.tsx` checks approved global controls and radius hygiene. | FIXED for the tested DOM/token contract; expanded controls are not human-verified. |
| Component preview and override isolation | `ThemeDesignerStudio.tsx` imports and renders real shared UI primitives in light/dark preview surfaces; `componentRegistry.ts` defines 25 shared components, 10 designer groups and a separate `MISSING_COMPONENTS` checklist. Toast is a Feedback group member. | `tests/settings/themeWorkspaces.test.tsx` (9 tests) asserts real shared buttons, both preview surfaces, Toast under Feedback and no "Toast Builder"; `tests/settings/themeComponentTokens.test.ts` (9 tests) asserts registry families, sparse per-mode overrides and no cross-component leakage. | FIXED |
| Presets, saved-theme identity CRUD and confirmations | `ThemePresetLibrary.tsx` exposes preset preview/apply/default, saved-theme save/rename/duplicate/delete/favorite/default, strict import preview, versioned export and reset/delete dialogs. `themeBuilderStore.ts` owns the corresponding actions. | `tests/theme/themePersistence.test.tsx` (2 tests) covers remount/refresh restoration and reset confirmation; the delete confirmation is implemented in `ThemePresetLibrary.tsx` and exercised by the same UI test suite's dialog wiring. | FIXED |
| Strict, versioned portability | `createThemeBundle()` emits `bundleVersion`, `app`, `identity`, `config` and `library`; `validateThemeBundle()`/`validateThemeLibraryStrict()` fail closed on unknown keys, wrong versions, dangling references and identity mismatch; legacy `appearance: "auto"` normalizes to `system`. | `tests/theme/themeImportExport.test.ts` (4 tests) covers versioned self-identifying bundles, no mutation on invalid payloads, legacy auto normalization and library strictness; `tests/settings/themeBuilder.test.tsx` covers preview-before-apply. | FIXED |
| Server-shared profile contract | `themeProfileApi.ts` uses allowlisted internal resource key `themeProfiles` (`settings.manage`, code `theme-designer-workspace`) and validates responses through `validateThemeBundle()` before commit. `enterpriseCatalog.ts`, backend registry and `enterprise.schemas.ts` mirror the allowlisted resource. Missing/failed profiles leave local settings in use. | `tests/theme/themeProfiles.test.ts` (7 tests) covers permission denial, load/save failure safety, malformed payload rejection, local fallback and versioned identity storage. Transport is mocked. | PARTIAL — contract present; real round trip unverified (finding 3). |
| Aggregate test and gate evidence | Raw run in `docs/PHASE2_VERIFICATION_LOG.md`: `themeBuilder.test.tsx` 10, `themeColor.test.ts` 9, `themeComponentTokens.test.ts` 9, `themeWorkspaces.test.tsx` 9, `themeProfiles.test.ts` 7, `themeImportExport.test.ts` 4, `themeModeAuthority.test.tsx` 4, `themeTokenGroups.test.ts` 4, `themePersistence.test.tsx` 2 = **9 files / 58 tests passed**. | Same log records exit 0 for root lint/typecheck/tests, enterprise coverage, data integrity, i18n audit, design audit, security audit, responsive manifest and web/backend builds. Workflow E2E exited 0 with one skipped test; no executed workflow claim is made. | Pass evidence accepted from raw log. The dedicated test report is stale (see Remaining limitations). |

## Prior findings disposition (FIXED / PARTIAL / OUT OF SCOPE with rationale)

### 1. High — Preset/saved-theme appearance bypassing mode authority — PARTIAL

Runtime bypass is fixed. `commitWithAppearance()` routes requested appearances through `useThemeStore.getState().setTheme()`, which is the store action exposed as `setPreference` by `useThemeModeAuthority()`. `applyPreset()`, `applySavedTheme()`, `importConfig()` and shared-profile load use that path; `commit()` derives `config.appearance` from `authorityMode()`; `applyThemeBuilder()` no longer writes `data-theme`. The authority tests confirm preset/saved-theme routing and that token application does not overwrite the mode attribute.

The first-paint half remains partial: `apps/web/src/app/[locale]/layout.tsx` still contains `if (appearance === "light" || appearance === "dark") { root.setAttribute("data-theme", appearance); ... }`. Although normal commits keep builder appearance aligned with the authoritative `theme` key, a stale or manually conflicting stored config can still override the authoritative preference before hydration. No test executes this boot script.

### 2. High — Default theme was metadata only — PARTIAL

`resolveStartupConfig(library)` now seeds a fresh workspace from the starred preset or saved theme, and `hydrate()` uses it when no builder config is stored; `setDefaultTheme()` validates IDs before writing the flag. The UI marks the selected default with `aria-pressed`.

Evidence is implementation-level only. None of the 9 theme test files asserts that a starred saved theme becomes the active config on a fresh startup, so this is implemented but not independently verified by the available suite.

### 3. High — No server/shared persistence — PARTIAL

The client contract is present: `themeProfileApi.ts` targets the internal allowlisted `themeProfiles` resource guarded by `settings.manage`, sends a versioned profile, and the store validates loaded bundles before commit. Malformed, failed or missing profiles leave local workspace state intact; deterministic local fallback remains for preference and offline use. The 7 profile tests cover those branches with mocked transport.

End-to-end persistence remains unverified. The tests mock `fetchThemeProfile`/`saveThemeProfile`, and the payload shapes diverge: the client sends `{ schema, version: 1, config, library }`, while backend `themeProfilePayloadSchema` accepts an optional string `version`, `global`, `components` and documents that unknown top-level keys are stripped. A real save/load round trip through the backend is therefore not established by this audit.

### 4. High — Incomplete global-token authoring UI — FIXED

`ThemeBuilder.tsx` now provides explicit editors for all color families, typography, spacing/layout, global design tokens, accessibility, navigation and custom sections, while component-specific controls stay in the Studio. Expanded groups mount on open to avoid a large initial DOM. `tests/settings/themeBuilder.test.tsx` verifies the approved initial controls and absence of component-specific controls; `tests/theme/themeTokenGroups.test.ts` verifies token propagation. No human control-by-control claim is made.

### 5. Medium — Stored tokens dead because CSS consumed different variables — FIXED

`consumedTokenAliases()` maps builder settings onto the variables that shared CSS actually consumes and keeps `--theme-*` fallbacks. The baseline dead writes (`--theme-animation-intensity`, `--theme-dashboard-columns`, `--theme-icon-radius`, `--theme-section-width`, `--theme-surface-elevation`, `--theme-vertical-rhythm`) are no longer emitted by runtime application. Data-attribute-driven settings are intentionally left as root attributes because those attributes are the real consumer. Automated tests assert the aliases and removal of the named dead writes.

### 6. Medium — Duplicated no-flash logic — PARTIAL

The layout now serializes `THEME_SCRIPT_FALLBACKS` and component override metadata from single shared sources, and runtime authority precedence was repaired for normal commits. However, the inline script still reimplements color parsing, contrast, shadow math and most token emission independently of `themeBuilderStore.ts`, and it still contains the explicit builder-appearance override described in finding 1. Both the deduplication and first-paint precedence goals are incomplete; no boot-script test closes the gap.

### 7. Medium — Import/export covered only current config — FIXED

Bundles are versioned and self-identifying and now include theme identity and library metadata. Validation is strict for versions, app key, identity match, library references and unknown keys; invalid imports leave config, preview, library and persisted storage unchanged. Legacy `appearance: "auto"` is normalized to `system` without persisting the legacy value. Covered by `themeImportExport.test.ts` and the import-preview test in `themeBuilder.test.tsx`.

### 8. Medium — Responsive preview and quick-edit drawer orphaned — FIXED

`theme-designer/page.tsx` now renders both `ThemeBuilderResponsivePreview` and `ThemeBuilderDrawer` alongside the builder, Studio and library. The unified-page DOM test renders the page composition. This is a wiring claim only; no visual layout review is asserted.

### 9. Low/Medium — Reset semantics and copy inconsistent — FIXED

`ThemePresetLibrary.tsx` states that reset restores the default theme and the light/dark/system preference while keeping saved themes. `themeBuilderStore.reset()` calls the shared authority with the default appearance, resets config and history, and leaves the library intact. `themePersistence.test.tsx` verifies cancel, confirm, mode reset and library retention.

### 10. Low — Competing legacy theme model — OUT OF SCOPE

`restaurant-pos/frontend/src/store/themeStore.ts` still defines the unrelated `modern | tamil-heritage | vintage | classic | dark | light` union and writes a different root attribute; it remains unmarked as legacy. It is not imported by the current web app path and is outside Agent 03's strict ownership in `docs/AGENT_OWNERSHIP.md`. No removal or annotation was attempted in this workstream; it remains a maintenance hazard and a documented limitation.

## Remaining limitations

- No pixel comparison, screenshot review, browser launch or human control-by-control interaction was performed. All pass claims are source/DOM/state assertions or raw command outputs.
- `docs/THEME_DESIGNER_TEST_REPORT.md` has been finalized with the executed 9 files / 58 tests evidence; no human control-by-control matrix is claimed there.
- The pre-hydration script has no direct automated test. A stale stored builder `appearance` can still take first-paint precedence over the authoritative `theme` key.
- Shared-profile tests mock transport. Real backend validation, persistence, authorization and retrieval are unverified, and the client/backend payload shapes currently differ as described in finding 3.
- Startup application of a starred default theme is implemented but lacks a dedicated assertion.
- Expanded global token groups are mounted on open; automated tests assert the initial approved controls and selected paths, not every expanded control through interaction, refresh, light/dark switching and reset.
- `frontend/src/store/themeStore.ts` remains unchanged and unmarked; see finding 10.
- Workflow E2E exited 0 with its single test skipped in the raw log; no executed workflow coverage is claimed.

## Ownership boundaries

- `apps/web/src/store/themeStore.ts` owns light/dark/system mode only: `THEME_MODES`, preference persistence, OS `matchMedia` subscription, `data-theme`, `colorScheme` and `resolvedMode`. `useThemeModeAuthority()` returns `{ preference, resolvedMode, setPreference, applyPreference }` and is the single authority.
- `apps/web/src/store/themeBuilderStore.ts` owns theme data, token emission, library CRUD, preview/apply state, derived `config.appearance`, strict versioned import/export and the shared-profile client contract. It must not own `data-theme`.
- `apps/web/src/app/[locale]/layout.tsx` owns first-paint bootstrap only. It consumes serialized fallback and registry metadata; its remaining duplication and appearance precedence gap are recorded above rather than reassigned.
- `apps/web/src/components/providers/Providers.tsx` owns hydration-time application of mode and tokens without mutating persisted preference.
- `packages/ui/src/styles/tokens.css` owns real token consumption. Emitted builder tokens must map to consumed variables with `--theme-*` fallbacks or be represented as root data attributes; no setting may be preview-only.
- `apps/web/src/lib/theme/componentRegistry.ts` owns the shared-component contract, group mapping and the unavailable-component checklist. Toast remains in Feedback Components; there is no separate Toast Builder.
- `ThemeBuilder.tsx` owns global token authoring. `ThemeDesignerStudio.tsx` owns real shared-component preview and per-component, per-mode overrides. `ThemePresetLibrary.tsx` owns identity CRUD, confirmations, portability and shared-profile UI. The unified page owns wiring of the responsive preview and drawer.
- Route ownership is limited to `/theme-designer` as canonical and `/theme-builder` as compatibility redirect. Navigation and locale files remain with Agent 04; backend/catalog/permission surfaces remain with Agents 00/01; `docs/THEME_DESIGNER_TEST_REPORT.md` remains with Agent 05. This audit edits only `docs/THEME_DESIGNER_AUDIT.md`.
