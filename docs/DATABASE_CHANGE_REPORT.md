# SKYVIEW POS â€” Database change report

Branch: `repair/fork-hardening`.<br>
Scope: local Prisma schema, migrations, indexes, constraints, relations, transaction safety and data repair scripts.<br>
Status: **final local verification complete**. No production schema is mutated. All changes are local migrations reviewed with Prisma generate, the local test-database setup in `bun run test`, tests and the read-only integrity audit. Executed evidence: `docs/PHASE2_VERIFICATION_LOG.md`, `restaurant-pos/docs/DATA_INTEGRITY_AUDIT_RUN.json` and `docs/DATA_INTEGRITY_REPORT.md`. No deploy, push or live schema mutation was performed.

## Baseline schema state

Authoritative schema: `restaurant-pos/backend/prisma/schema.prisma`. Archived `database/schema.prisma` and `database/schema.postgres.prisma` are older/divergent references and must not be copied over the authoritative file.

Existing forward migrations before Phase 2:

1. `20261120205845_init`
2. `20261121000000_nest_architecture` â€” audit `before/after/ip/userAgent`, soft deletes
3. `20261121010000_menu_scheduling_branch_pricing`
4. `20261121120000_ingredient_batches`
5. `20261122130000_username_password_reset`
6. `20261122140000_staff_salary`
7. `20261122150000_business_expansion`
8. `20261122215702_monthly_salary_decimal` â€” `User.monthlySalary` Float â†’ Decimal
9. `20261123002333_automation_integrations` â€” workflow, approval, scheduled task and integration tables

## Phase 2 additive change

Agent 01 adds one forward migration named `enterprise_coverage` introducing `EnterpriseRecord`:

| Field | Type / constraint | Purpose |
|---|---|---|
| `id` | cuid, primary key | Stable record identity |
| `key` | string, indexed with `branchId` and `status` | Allowlisted catalog/resource key |
| `name` | string | Human-readable record name |
| `branchId` | string?, indexed | Branch isolation; nullable for global records |
| `status` | string, default `ACTIVE` | Lifecycle state |
| `payload` | Json | Schema-validated catalog field values |
| `createdById` / `updatedById` | string?, nullable user relations | Actor provenance |
| `deletedAt` | datetime?, indexed with `branchId` | Soft archive/restore |
| `createdAt` / `updatedAt` | datetime | Timestamps |

The migration is additive: no existing row is rewritten, dropped or truncated. Reverse relations on `User` and `Branch` use explicit relation names to avoid ambiguity with existing relations.

## Migration actually applied

- Final migration directory: `restaurant-pos/backend/prisma/migrations/20261123014810_enterprise_coverage/` with `migration.sql`.
- It creates `EnterpriseRecord` with `id` (cuid PK), `key`, `name`, nullable `branchId`, `status` (default `ACTIVE`), `payload`, nullable `createdById`/`updatedById`, nullable `deletedAt`, `createdAt` and `updatedAt`.
- Indexes created: `EnterpriseRecord_key_branchId_idx`, `EnterpriseRecord_key_status_idx`, `EnterpriseRecord_branchId_deletedAt_idx`.
- Foreign keys point to `Branch.id`, `User.id` (created by) and `User.id` (updated by) with `ON DELETE SET NULL ON UPDATE CASCADE`. The authoritative `schema.prisma` uses explicit relation names `EnterpriseRecordBranch`, `EnterpriseRecordCreatedBy` and `EnterpriseRecordUpdatedBy` to avoid ambiguity.
- The migration is additive: no existing row is rewritten, dropped or truncated.
- The local test database setup in the `bun run test` gate applied **10 migrations**: the 9 pre-existing migrations plus `20261123014810_enterprise_coverage`, then reported "All migrations have been successfully applied", seeded the DB and reported "Test database ready: prisma/test.db".
- No `migration.postgres.sql` file exists for `20261123014810_enterprise_coverage`; only the eight earlier migration directories carry that manual PostgreSQL variant. `prisma migrate deploy` does not invoke those manual files.

## Executed verification results

All 13 Phase 2 gates in `docs/PHASE2_VERIFICATION_LOG.md` exited **0 (pass)**. Database-relevant results:

| Check | Evidence | Result |
|---|---|---|
| Prisma generate | `bun prisma:generate`, gate 1 | Pass; Prisma Client v6.19.3 generated from `prisma/schema.prisma` |
| Lint / typecheck | Gates 2 and 3 | Pass (0 errors, 1 known mobile warning) |
| Local test DB + migrations | Gate 4 setup output | Pass; 10 migrations applied to `file:./test.db`, seed complete |
| Unit and integration tests | Gate 4 | Pass; backend 36 files / 210 tests including all 11 enterprise API tests |
| Catalog/registry parity | Gate 5 | Pass; 8/8 assertions, 164 entries / 13 sections plus internal `themeProfiles` |
| Read-only integrity audit | Gate 6 | Pass; 14/14 checks `OK`, 0 findings |
| Transactional workflow behavior | Gate 4, enterprise API suite | Pass; stock transfer verified on both branches, finance workflow persisted, `NONE` reported where no real side effect exists |
| Workflow E2E | Gate 11 | Exit 0 with 1 test skipped in this run; no live migration or live database mutation involved |
| Web/backend production builds | Gates 12 and 13 | Pass |

## Read-only data integrity audit â€” 14/14

Two executed runs are on record. `restaurant-pos/docs/DATA_INTEGRITY_AUDIT_RUN.json` was generated at `2026-11-23T02:14:26.018Z`; the verification log run was generated at `2026-11-23T02:25:59.357Z`. Both report `fatalErrors: []`, `summary.checksTotal: 14`, `ok: 14`, `issues: 0`, `unavailable: 0`, `errors: 0` and `findingCount: 0`. The runs used a configured `DATABASE_URL` with provider reported as `unspecified` and the Prisma client at `node_modules/@prisma/client`. No production records were inserted, reset or truncated.

| Check id | Status | Count | Notes from the executed output |
|---|---|---:|---|
| `orders.missingReferences` | OK | 0 | 0 dangling branch/customer/createdBy references |
| `orderItems.missingReferences` | OK | 0 | 0 missing orders, 0 missing menu items |
| `payments.referencesAndOverpayment` | OK | 0 | 0 dangling orders, 0 overpayments |
| `payments.duplicateActiveIdempotencyKeys` | OK | 0 | 0 duplicate keys, 0 duplicate rows (case-folded, active only) |
| `refunds.referencesAndOverpayment` | OK | 0 | 0 dangling orders, 0 over-refunds, 0 refunds without payments |
| `kitchenTickets.missingOrder` | OK | 0 | No missing order references |
| `inventory.referencesAndNegativeQuantity` | OK | 0 | 0 missing ingredient/branch, 0 negative quantities |
| `ingredientBatches.expiredPositiveAndMissingIngredient` | OK | 0 | 0 expired positive batches, 0 missing ingredients |
| `purchaseOrderItems.missingReferences` | OK | 0 | 0 missing POs, 0 missing ingredients |
| `stockAdjustments.missingReferences` | OK | 0 | 0 missing ingredients, 0 missing branches |
| `users.missingRoleOrBranchAndDuplicateEmails` | OK | 0 | 0 missing roles, 0 dangling branches, 0 duplicate emails; 1 blank branch is the global superadmin/owner row by design (informational, `unexpectedBlankBranch: 0`) |
| `roles.permissionKeysUnknown` | OK | 0 | 0 missing permission rows, 0 unknown permission keys |
| `auditLogs.missingActor` | OK | 0 | 0 missing actors on actor-required actions, 0 dangling actors |
| `enterpriseRecords.catalogBranchAndRestore` | OK | 0 | 0 unknown catalog keys, 0 dangling branches, 0 archives without RESTORE audit; `catalogKeyCount: 164` |

## Transactional workflow evidence

`backend/src/nest/enterprise/enterprise-workflows.ts` applies real effects inside the service transaction: `applyStockTransfer` checks source stock, decrements source and increments destination inventory and writes both stock adjustments; `applyStockCount` sets inventory and records variance; `applyCashMovement` updates an open shift's cash; finance keys persist a record; `reverseSideEffects` undoes a prior version's stock/count/cash effects on edit. Every workflow without a handler reports `sideEffects: "NONE"`. The enterprise API suite exercised the stock transfer (both inventories moved in one transaction), finance persistence in the accounts-payable report, and the `NONE` case.

## Residual risks and limitations

- **PostgreSQL deployment blocker (unresolved).** The runtime honors `POSTGRES_URL` while Prisma CLI/migrate reads `DATABASE_URL`; manual `migration.postgres.sql` files are not invoked by `prisma migrate deploy`. No clean-database PostgreSQL migration rehearsal and no live PostgreSQL migration was performed.
- `20261123014810_enterprise_coverage` has no PostgreSQL-specific SQL variant, so the `EnterpriseRecord` table has not been verified on PostgreSQL even by the repository's manual migration files.
- Integrity results reflect the configured local database used by the two executed runs; they are not a statement about production data. The provider was reported as `unspecified`.
- The migration is forward-only; no down/rollback migration was part of this work, and no backup/restore rehearsal was executed as part of the Phase 2 gates.
- The workflow E2E gate skipped its single test in this run; both-sides-of-a-transfer verification comes from the API test, not a live POS workflow run in the Phase 2 log.
- `docs/DATA_INTEGRITY_REPORT.md` now records the executed 14/14 result; the earlier Agent 05 â€œno audit executed / PENDINGâ€ section is historical and superseded.

