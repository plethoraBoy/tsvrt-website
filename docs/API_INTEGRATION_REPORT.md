# SKYVIEW POS â€” API integration report

Branch: `repair/fork-hardening`.<br>
Scope: every new enterprise resource/report/system endpoint plus all existing module APIs used by the 164-item navigation.<br>
Status: **final local verification complete**. Executed evidence: `docs/PHASE2_VERIFICATION_LOG.md` (all 13 Phase 2 gates exit 0), the frozen shapes in `docs/API_CONTRACTS.md`, and the enterprise API suite recorded inside the `bun run test` gate. No deploy, push or live schema mutation was performed.

## Contract summary

| Surface | Endpoint | Response | Notes |
|---|---|---|---|
| Descriptors | `GET /api/enterprise/descriptors`, `GET /api/enterprise/descriptors/:key` | descriptor list/detail | Drives the web workspace forms and columns; unknown keys 404 |
| Resource list | `GET /api/enterprise/resources/:key` | `{ items, total, page, pageSize, descriptor }` | Supports `branchId`, `status`, `search`, `from`, `to`, `page`, `pageSize` |
| Resource detail | `GET /api/enterprise/resources/:key/:id` | item + descriptor | Branch-checked |
| Resource create | `POST /api/enterprise/resources/:key` | created item | Zod-validated, audited |
| Resource update | `PATCH /api/enterprise/resources/:key/:id` | updated item | Before/after audit, branch-checked |
| Resource archive | `DELETE /api/enterprise/resources/:key/:id` | archived item | Sets `deletedAt`; excludes from normal lists |
| Resource restore | `POST /api/enterprise/resources/:key/:id/restore` | restored item | Audited; visible through recycle-bin workflow |
| Report | `GET /api/enterprise/reports/:key` | `{ reportKey, period, branchId, rows, summary }` | Computed from persisted operational tables and enterprise records; honest empty arrays |
| System | `GET /api/enterprise/system/:key` | `{ key, status, generatedAt, sections }` | Real runtime/DB/config/filesystem state; no secrets |
| Theme profiles | same resource contract with key `themeProfiles` | persisted shared theme profiles | Internal key, not a navigation entry; `settings.manage` |

## Existing API clusters reused by catalog entries

Auth, users/roles/permissions, branches, menu/categories/variants/add-ons/schedules/branch prices, floors/tables, orders/splits, kitchen tickets/stations, payments/refunds/tax configs/discounts/invoices, ingredients/inventory/suppliers/POs/batches/reorder alerts, customers/loyalty/feedback, recipes, waste, shifts/attendance, reservations, reports/exports, settings, POS drafts, automation rules/runs/approvals/tasks and integration connections/logs/webhooks.

## Integration acceptance rules

1. Frontend calls only allowlisted catalog keys; no arbitrary model/table names.
2. Request payloads are generated from catalog field schemas and validated client-side, then revalidated by Zod on the server.
3. Branch-bound callers are pinned to their JWT branch for reads, writes, reports and system data.
4. Management actions are hidden in the UI by `usePermissions()` and enforced by backend effective-permission resolution.
5. Mutations invalidate React Query caches and show real success/error toasts; no optimistic fake rows.
6. Reports derive values from persisted data only; empty states show zeros/empty arrays with the applied filters.
7. System payloads are screened for secret-like keys and never contain credentials, connection strings, tokens or raw stacks.
8. Workflow side effects are reported truthfully: real transactional handlers for stock/cash/finance/count workflows, `sideEffects: "NONE"` otherwise.
9. Payment/refund calls continue to require stable UUID `Idempotency-Key` headers.
10. Every mutation writes an audit row with request id, actor, branch, reason, user agent and before/after snapshots.

## Executed verification results

### Phase 2 gate matrix

All 13 gates in `docs/PHASE2_VERIFICATION_LOG.md` exited **0 (pass)**. The log is the raw evidence; the table below is an index, not a replacement for it.

| # | Gate | Command | Exit | Recorded result |
|---|---|---|---|---|
| 1 | Prisma generate | `bun prisma:generate` | 0 | Prisma Client v6.19.3 generated |
| 2 | Lint | `bun run lint` | 0 | 0 errors, 1 known warning (`useSyncEngine.ts:25`) |
| 3 | Typecheck | `bun run typecheck` | 0 | Pass |
| 4 | Unit and integration tests | `bun run test` | 0 | All workspace suites pass; backend 36 files / 210 tests (includes `tests/enterprise-api.test.ts`, 11 tests), web 65 files / 318 tests, mobile 18 files / 65 tests, desktop 11 files / 36 tests |
| 5 | Enterprise coverage contract | `bun run test:enterprise:coverage` | 0 | 8/8 assertions pass |
| 6 | Read-only data integrity audit | `bun run test:data:integrity` | 0 | 14/14 checks OK, 0 findings |
| 7 | Enterprise responsive manifest | `bun run test:enterprise:responsive` | 0 | Manifest generated; `execution.executed: false`, `visualPass: null` |
| 8 | i18n audits | `bun i18n:audit` | 0 | Catalogs match (2406 keys in this run); 752 static web keys, 22 dynamic namespaces |
| 9 | Design system audit | `bun design:audit` | 0 | Pass |
| 10 | Security audit | `bun security:audit` | 0 | `âž¤ YN0001: No audit suggestions` |
| 11 | Workflow E2E | `bun run test:workflow` | 0 | Exit 0 with 1 test skipped in this run (no live E2E base URL configured) |
| 12 | Web production build | `bun run build:web` | 0 | Next.js 16.4.6 compiled; 265 static pages generated; standalone server prepared |
| 13 | Backend production build | `bun run build:backend` | 0 | Static assets copied into `dist/assets` |

### Catalog and registry parity â€” 8/8

`bun run test:enterprise:coverage` passed every assertion recorded in the log:

| Assertion | Result |
|---|---|
| Catalog has 164 entries across 13 uniquely ordered sections | Pass |
| Surface counts match the frozen 68/1/39/46/10 contract | Pass |
| Nav keys and routes are unique except the explicit allowlist | Pass |
| Every permission is registered in shared and backend graphs (`superadmin` exempt as a role sentinel) | Pass |
| Nav/group/`enterprise.common` labels exist in en and ta | Pass |
| Every catalog surface resolves to a real web page file | Pass |
| Backend enterprise module files exist | Pass |
| Shared catalog keys and backend registry keys match exactly (164 nav keys plus internal `themeProfiles`) | Pass |

The backend allowlist in `backend/src/nest/enterprise/enterprise.registry.ts` mirrors the canonical 164-entry/13-section catalog in `packages/shared/src/enterpriseCatalog.ts`. `themeProfiles` is an internal, non-navigation resource key guarded by `settings.manage`; it is not a 165th catalog entry.

### Enterprise API suite â€” 11/11

The `bun run test` gate records `tests/enterprise-api.test.ts` with 11 tests, all passing. Test names below are taken from the test source; no per-endpoint response bodies or sample rows were captured in the evidence, so none are invented here.

| # | Test case | Area verified |
|---|---|---|
| 1 | keeps the backend registry in exact parity with the frozen shared catalog | Allowlist/registry parity |
| 2 | serves every allowlisted resource, report and system descriptor without a 500 | Descriptor surfaces |
| 3 | creates, lists, updates, archives, restores and audits a resource record | Resource lifecycle + audit |
| 4 | pins branch-bound users to their JWT branch | Branch isolation |
| 5 | denies cashier access to enterprise resources, audit reports and system state | Backend RBAC denial |
| 6 | returns 404 for unknown keys and never accepts arbitrary table names | No arbitrary model/table access |
| 7 | computes reports from real persisted orders and payments | Real report data |
| 8 | exposes real system state without connection strings or secrets | Secret-free system payloads |
| 9 | posts a stock transfer as one transaction that moves both branch inventories | Transactional side effects |
| 10 | persists finance workflows and includes them in the accounts-payable report | Finance workflow persistence |
| 11 | reports NONE for workflows without a real integration | Truthful `sideEffects` |

### Contract surface disposition

Response shapes below are the frozen shapes from `docs/API_CONTRACTS.md`, not newly captured response samples.

| Surface | Frozen contract | Executed evidence | Status |
|---|---|---|---|
| Descriptors | `GET /api/enterprise/descriptors`, `GET /api/enterprise/descriptors/:key` | API test 2; coverage test 8/8 | Pass |
| Resource list/detail | `{ items, total, page, pageSize, descriptor }`; detail branch-checked | API tests 2â€“4 | Pass |
| Resource create/update/archive/restore | Created/updated/archived/restored item; soft archive, audited restore | API test 3 | Pass |
| Report | `{ reportKey, period, branchId, rows, summary }` from persisted data | API tests 2, 7, 10 | Pass |
| System | `{ key, status, generatedAt, sections }`, no secrets | API tests 2, 8 | Pass |
| Theme profiles | Same resource contract, internal key `themeProfiles`, `settings.manage` | Coverage test 8/8; registry key present | Pass |
| Existing module APIs | Auth, users/roles/permissions, branches, menu, orders, kitchen, payments, inventory, customers, reports, settings, drafts, automation, integrations | Backend suite pass (36 files / 210 tests); `bun run test` exit 0 | Pass |
| Payment/refund idempotency | Valid UUID `Idempotency-Key`; replays return original result | `payments-idempotency-contract.test.ts` and web `paymentIdempotency.test.ts` pass in gate 4 | Pass for recorded tests |

### Acceptance rules â€” evidence mapping

| Rule from the baseline section | Status | Evidence |
|---|---|---|
| 1. Allowlisted catalog keys only | Pass | Coverage 8/8; API tests 1 and 6 |
| 2. Client Zod validation rechecked with server Zod | Pass (API/backend) | `parseBody(...)` on every enterprise route that takes a request body or query object in `enterprise.controller.ts`; `bun run test` exit 0 |
| 3. Branch-bound callers pinned to JWT branch | Pass (API) | API test 4 |
| 4. Management actions hidden by `usePermissions()` and enforced server-side | Backend pass; browser UI sweep still running | API test 5; page-guard tests pass in gate 4 |
| 5. Cache invalidation and real toasts, no fake rows | Web suite pass; no browser assertion here | Gate 4 web results (65 files / 318 tests) |
| 6. Reports from persisted data with honest empty states | Pass | API tests 7 and 10 |
| 7. Secret-free system payloads | Pass | API test 8; redaction in `enterprise-system.service.ts` |
| 8. Truthful workflow `sideEffects` | Pass | API tests 9â€“11; `enterprise-workflows.ts` |
| 9. Stable UUID `Idempotency-Key` for payments/refunds | Pass for recorded contract tests | Gate 4 contract tests; no new live payment replay executed in this run |
| 10. Audit row on every mutation | Pass | API test 3; audit writes in enterprise services |

## Residual risks and limitations

- **Browser/permission sweep is still executing separately.** No browser-verified cashier UI result is claimed here. API-level RBAC is verified: the cashier-denial test passed, and effective permissions are resolved on the backend from Role Management.
- The responsive manifest gate exited 0 for **generation only** (`executed: false`, `visualPass: null`); it asserts no visual result.
- The workflow E2E gate exited 0 with its single test **skipped** in this run. Earlier live workflow evidence (1/1 with `POS_E2E_BASE_URL=http://localhost:4000`) is documented in `docs/FINAL_QA_REPORT.md`; it was not re-executed as part of the Phase 2 log.
- No per-endpoint response samples or failure/retry transcripts were captured in the executed evidence. This report lists the frozen contract shapes and the executed test assertions only.
- PostgreSQL deployment remains blocked: the runtime honors `POSTGRES_URL`, Prisma CLI/migrate reads `DATABASE_URL`, and manual `migration.postgres.sql` files are not invoked by `prisma migrate deploy`. No live PostgreSQL migration was performed.
- Nest logged `ContextUtils` warnings about missing decorator metadata under `tsx`/esbuild during the test boot. Enterprise routes still validate through explicit `parseBody(...)` Zod schemas, and the integration controllers use explicit `@Inject(...)`. The raw warnings remain in the verification log for review.
- Test-count and page-count figures in `docs/ENGINEERING_REPORT.md` / `docs/FINAL_QA_REPORT.md` predate the Phase 2 additions (backend 35/199 vs 36/210 here; 75 web pages vs 265 generated here). Treat `docs/PHASE2_VERIFICATION_LOG.md` as the current Phase 2 evidence.

