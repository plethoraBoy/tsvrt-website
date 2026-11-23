# SKYVIEW POS — Agent ownership

Branch: `repair/fork-hardening`<br>
Rule: one writer per file at any time. Cross-cutting findings are routed to the current owner, never edited directly by another agent.

## Active implementation owners

| Agent | Write ownership | Must not touch |
|---|---|---|
| 00 Lead Architect/Orchestrator | `docs/**`, `.github/**`, root `.gitignore`, `restaurant-pos/scripts/**`, `restaurant-pos/documentation/**`, `apps/desktop/**`, integration, commits, validation | Live production systems, remote branches without approval |
| A — Theme & Component Studio | `apps/web/src/app/[locale]/(app)/theme-designer/**`, `theme-builder/**`, `apps/web/src/components/settings/Theme*`, `ThemeBuilderDrawer.tsx`, `apps/web/src/store/theme*.ts`, `apps/web/src/lib/theme/**`, shared locale theme keys | Other web files, backend, mobile, desktop |
| B — Backend/DB/Security | `backend/src/**`, `backend/prisma/**`, `backend/tests/**`, `packages/validation/src/index.ts` | Web, mobile, desktop, docs |
| C — Mobile/Android | `apps/mobile/**` | Web, backend, desktop |
| D — Web CRUD/Audit/Dashboard/Shell | `apps/web/src/app/**` except theme/new automation/integration pages, `apps/web/src/components/**` except Theme*/new automation+integration components, `apps/web/src/config/navigation.ts`, web tests existing before this phase | Theme-owned files, new module paths, locale JSON (lead adds keys), backend, mobile, desktop |
| E — Automation/Integrations Backend | `backend/src/**` new automation/integration files and registration, `backend/prisma/**`, `backend/tests/**` new module tests | Existing unrelated backend files unless required for registration, web, mobile, desktop, docs |
| F — Automation/Integrations Web | `apps/web/src/app/[locale]/(app)/automation/**`, `.../integrations/**`, `apps/web/src/components/automation/**`, `apps/web/src/components/integrations/**`, matching new web tests | Navigation registry, theme store, locales, existing web files, backend, mobile, desktop |

## Mandated responsibility mapping

The runtime exposes general and explore subagents; the 28 mandated roles are consolidated as follows:

| Mandated agent | Covered by |
|---|---|
| 00 Lead Architect | Lead |
| 01 UI/UX Design System | Read-only design audit + Agents A/D |
| 02 Navigation Architecture | Agent D |
| 03 Overview Module | Agent D |
| 04 Service Operations | Agent D + existing backend |
| 05 Kitchen Operations | Existing web/backend + Agent D shell integration |
| 06 Inventory & Procurement | Agent B backend + Agent D web |
| 07 Finance & Accounting | Agent B backend + Agent D web |
| 08 Customer & Marketing | Existing modules + Agent D |
| 09 People & Workforce | Agent B backend + Agent D web |
| 10 Multi-branch Management | Agent B branch scoping + Agent D web |
| 11 Reports & BI | Agent B reports/exports + Agent D web |
| 12 Audit & Governance | Agent D |
| 13 Automation & Workflows | Agent E backend + Agent F web + Agent D navigation |
| 14 Integrations & Connectivity | Agent E backend + Agent F web + Agent D navigation |
| 15 System Administration | Agent D + Agent A theme + Agent B backend |
| 16 Backend & API Engineer | Agent B |
| 17 Database Architect | Agent B + lead backup/migration review |
| 18 Web Application Engineer | Agent D |
| 19 Desktop Application Engineer | Lead |
| 20 Mobile Application Engineer | Agent C |
| 21 Security & RBAC Engineer | Agent B |
| 22 Automated Testing Engineer | All agents in their owned tests; lead runs full suites |
| 23 Web QA Engineer | Lead browser QA + Agent D fixes |
| 24 Desktop QA Engineer | Lead desktop tests |
| 25 Mobile QA Engineer | Agent C + device/SDK limitation report |
| 26 Performance Engineer | Lead audits/build checks; deeper profiling remains scoped |
| 27 Build & Release Engineer | Lead builds; no deployment without authorization |

## Completed audits (read-only)

- Architecture/DevOps audit: monorepo, env, CORS, deployment manifests.
- Diagnostic runner: baseline blockers and test setup.
- Desktop/mobile audit: Electron startup/offline queue, APK build constraints.
- POS business-logic audit: order pricing, payment idempotency, status machine, CORS sockets.
- Backend/database/security audit: auth, RBAC, branch scope, migrations.
- Web/design-system audit: theme ownership, navigation registries, shell integration, i18n.

## Ownership changes made during execution

- Lead added `apps/desktop/**` to its own ownership after the desktop/mobile audit.
- Backend scope was corrected after verification showed several reported POS “criticals” were already fixed at `463f721`; Agent B was redirected to BE-01/03/04/05/06/10/13/15/18 and config wiring.
- Web audit findings were routed to Agent A (THEME-01/02/03, TOKENS-01) and Agent D (NAV-01/02/03, SHELL-01, SEARCH-01, I18N-01, TABLE-01).
- Backend client-contract changes were routed to Agents C and D; neither was allowed to edit backend files.
- i18n audit missing keys were fixed by Agent D without editing locale JSON; lead owns shared locale JSON additions.
- Structural audit found two missing primary modules; Agents E/F were created with additive backend and isolated web ownership, and API contracts were frozen before implementation.
- Payment/refund UUID `Idempotency-Key` contract changes were routed to Agents C and D without backend edits.

## Conflict policy

1. Never overwrite another agent's file.
2. If a shared file must change, the lead reassigns ownership or merges explicitly.
3. Generated artifacts, secrets and build output are not committed.
4. Any force-push, deploy or live schema mutation requires explicit user authorization.
