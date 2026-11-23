# SKYVIEW POS — Master implementation plan

Branch: `repair/fork-hardening`<br>
Base: `origin/main` `30aeb48548dd606b1756fa82b398e542462e5f13`<br>
Lead: orchestrator session<br>
Status: **implementation and verification complete**; no deployment performed.

## 1. Objective

Deliver a working, integrated enterprise SKYVIEW POS across the existing web, desktop, mobile, backend and database codebases. No parallel demo, replacement architecture or mock-data application is permitted. Existing working behaviour is preserved.

## 2. Actual stack discovered

- Monorepo root: `restaurant-pos/` on Yarn 4.18.1, Node >=20.19.0, TypeScript 5.9, Vitest 3.2.
- Web: Next.js App Router under `apps/web`, localized routes at `apps/web/src/app/[locale]`, Zustand stores, Tailwind/shared UI primitives.
- Backend: Express gateway mounting a NestJS application under `/api`; Prisma ORM with SQLite local schema/migrations and PostgreSQL migration variants added for manual deployment.
- Mobile: Expo/React Native under `apps/mobile`, NativeWind, offline queue and sync engine.
- Desktop: Electron under `apps/desktop`, bundling the standalone Next server, local store and offline queue.
- Shared packages: `packages/*`, including UI, validation and locale catalogs.
- Tests: workspace Vitest suites, backend DB tests, workflow API test, audit scripts (`lint`, `typecheck`, `i18n:audit`, `design:audit`, `security:audit`).

## 3. Non-negotiable rules

1. Work only in the existing repository.
2. Backend authorization is authoritative; Role Management is the source of truth for permissions.
3. Do not introduce duplicate component systems or a separate Toast builder.
4. Toast settings stay inside Feedback Components in the Component Preview Studio.
5. Component overrides are isolated: changing Button must not alter Card/Input/Table/Toast/Modal/Navigation.
6. No secrets, signing keys or production environment values are committed.
7. No push, force-push, deploy, live schema mutation or reset of user branches without explicit authorization.
8. Keep the running app visible in the Review pane during parallel work.
9. Every claimed result must be backed by an executed command, browser observation or file evidence.

## 4. Phase gates

| Phase | Gate | Evidence required |
|---|---|---|
| P1 Discovery | Repository inspected; ownership and contracts frozen | `docs/AGENT_OWNERSHIP.md`, `docs/API_CONTRACTS.md` |
| P2 Parallel implementation | Disjoint file ownership respected | Agent reports; `git status` review |
| P3 Integration | All agent diffs reviewed; conflicts resolved | `docs/INTEGRATION_CHECKLIST.md` |
| P4 Automated verification | lint, typecheck, tests, builds, audits pass | Command logs in `docs/FINAL_QA_REPORT.md` |
| P5 Browser/functional QA | Real POS workflow, navigation, theme, audit, RBAC verified | Browser DOM/snapshot observations |
| P6 Release artifacts | Web/backend/desktop/mobile builds attempted or blockers recorded | Artifact paths and honest limitations |
| P7 Acceptance | Final report and Git status delivered | `docs/FINAL_QA_REPORT.md`, `git status` |

## 5. Agent orchestration

The environment's subagent runtime provides general/explore workers rather than 28 simultaneously addressable named agents. The mandated 01–27 responsibilities are therefore consolidated into the active workers below; the full mapping is in `docs/AGENT_OWNERSHIP.md`.

- Lead Architect/Orchestrator: repository audit, ownership, contracts, integration, commits, validation, desktop fixes and final reporting.
- Six read-only audits: architecture/DevOps, diagnostics, desktop/mobile, POS business logic, backend/database/security, web/design system.
- Agent A: Theme Designer and Component Preview Studio.
- Agent B: Backend, database, security and RBAC hardening.
- Agent C: Mobile/Android rebuild and crash hardening.
- Agent D: Web CRUD, confirmation, audit, dashboard and shell integration.
- Agent E: additive Automation/Integrations backend models, APIs, RBAC, audit and tests.
- Agent F: isolated Automation/Integrations web pages, components and tests.

## 6. Execution sequence and critical path

1. Preserve baseline: verify lint/typecheck/tests/build before edits.
2. Launch audits and implementation agents with disjoint ownership.
3. Freeze contracts before parallel writes; route cross-cutting findings to the owning agent.
4. Integrate Agent A theme work into the live app first because the user explicitly requires it to remain visible.
5. Integrate Agent B backend work and rerun backend suite before web/mobile contract QA.
6. Integrate Agent D web shell work; keep Agent A theme APIs as the only light/dark mode authority.
7. Integrate Agent C mobile work; attempt APK build only with available SDK/signing, otherwise record the blocker.
8. Apply lead-owned desktop, CI, backup and documentation fixes.
9. Add and integrate Agents E/F for the two missing primary modules.
10. Rerun the complete gate matrix and realistic POS workflow.
11. Commit on `repair/fork-hardening`; do not push or deploy without explicit authorization.

## 7. Enterprise module coverage

The 13 primary modules and their subdivisions are implemented against existing routes rather than recreated. Eleven modules were already present; the structural audit found Automation & Workflows and Integrations & Connectivity missing, so additive backend models/APIs and dedicated `/automation` and `/integrations` web routes were implemented against frozen contracts. All 19 deep-linked workspace tabs were verified in the browser. The shared navigation registry is the single source for sidebar, mobile bar, search, active state and route guards. Page-specific audit history is exposed through `/audit` with module views. Role-based visibility is derived from backend permissions.

Primary modules: Overview; Service Operations; Kitchen Operations; Inventory & Procurement; Finance & Accounting; Customer & Marketing; People & Workforce; Multi-branch Management; Reports & Business Intelligence; Audit & Governance; Automation & Workflows; Integrations & Connectivity; System Administration.

## 8. Risk controls

- Branch-scoped queries use authenticated branch context; caller-supplied `branchId` and actor IDs are ignored.
- Destructive actions require confirmation dialogs and produce audit records.
- Write routes use allowlisted schemas; unknown fields are stripped.
- Payments require durable idempotency with expiry; overpayment is rejected.
- Loyalty redemption uses conditional transactional balance decrement.
- Socket authentication accepts only `auth.token` or `Authorization`, never query strings.
- PostgreSQL production migration remains a documented blocker until a clean-database `prisma migrate deploy` is verified.

## 9. Final disposition

All P1–P7 gates were executed locally. Final evidence: root lint (0 errors, 1 known warning), root typecheck pass, 141 test files / 681 tests pass, web/backend/desktop production builds pass, 19 deep-linked module tabs and 39 responsive states pass, real POS workflow 1/1 pass, and 9 local Prisma migrations up to date. Android release APK was rebuilt and signature-verified; desktop unpacked Windows package was built. No deploy, push or live schema change was performed. Full evidence is in `docs/FINAL_QA_REPORT.md` and `docs/ENGINEERING_REPORT.md`.
