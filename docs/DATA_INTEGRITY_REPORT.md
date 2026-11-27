# SKYVIEW POS â€” Data integrity report

Scope: orders, order items, modifiers, discounts, taxes, payments, receipts, KOT records, refunds, inventory, batches, suppliers, purchase orders, goods receipts, transfers, wastage, finance, customers, loyalty, workforce, users, roles, permissions, branches, settings, audit, notifications and integrations.

The audit distinguishes:

- missing required values,
- invalid references and orphan records,
- duplicate records,
- inconsistent foreign keys,
- incorrect calculations,
- stale cache/sync issues,
- inconsistent status values.

No production records are inserted, reset or truncated to satisfy this report. Genuine gaps are reported with source/creation workflow and shown as empty states in the UI.

## Agent 05 read-only audit script

`restaurant-pos/tests/data-integrity-audit.mjs` uses the generated Prisma client
(`backend/node_modules/@prisma/client`, falling back to the root workspace client)
and only issues `findMany` calls. It prints one JSON document containing
`generatedAt`, `database` (provider/source flags only), `catalog`, `fatalErrors`,
`checks` and `summary`. There are 14 checks. Each check reports `OK`, `ISSUES`, `UNAVAILABLE` (schema has
not landed yet) or `ERROR`, with a count, up to ten sorted sample IDs and a
breakdown. No URL, username or password is printed; connection-like strings in
errors are redacted.

Database selection mirrors `backend/src/config/runtime.ts`: `POSTGRES_URL` is
used only when `DATABASE_PROVIDER` is `postgresql`/`postgres`, otherwise
`DATABASE_URL`. Both `backend/.env` and root `.env` are read for unset variables
only. Missing schema models/fields produce `UNAVAILABLE` rather than a crash,
because the Phase 2 schema is still evolving.

### Implemented checks

| Check id | What is counted |
|---|---|
| `orders.missingReferences` | Missing required relation FK (branch); dangling customer/createdBy/branch IDs. Nullable customer/creator are reported as dangling only. |
| `orderItems.missingReferences` | Missing/dangling `orderId` or `menuItemId`. |
| `payments.referencesAndOverpayment` | Missing/dangling order; `amount > Order.total`. |
| `payments.duplicateActiveIdempotencyKeys` | Keys duplicated across active (unexpired, non-revoked) `IdempotencyKey` rows, case-folded and grouped across scopes. |
| `refunds.referencesAndOverpayment` | Missing/dangling order; refund amount greater than summed payments for that order; refunds with no payment rows (informational). |
| `kitchenTickets.missingOrder` | Missing/dangling `orderId`. |
| `inventory.referencesAndNegativeQuantity` | Missing/dangling ingredient or branch; negative quantity. |
| `ingredientBatches.expiredPositiveAndMissingIngredient` | Expired batches with positive quantity; missing/dangling ingredient. |
| `purchaseOrderItems.missingReferences` | Missing/dangling PO or ingredient. |
| `stockAdjustments.missingReferences` | Missing/dangling ingredient or branch. |
| `users.missingRoleOrBranchAndDuplicateEmails` | Missing/dangling role or branch; duplicate case-folded emails (nullable branch is informational). |
| `roles.permissionKeysUnknown` | RolePermission rows with absent permission row; Permission rows whose key is absent from both permission graphs, the catalog and documented legacy aliases. |
| `auditLogs.missingActor` | Actor required by action (CREATE/UPDATE/DELETE/ARCHIVE/RESTORE/APPROVE/REJECT/REFUND/PAYMENT/ADJUST/LOGIN/LOGOUT) but missing/dangling; dangling actor on any action is reported separately. |
| `enterpriseRecords.catalogBranchAndRestore` | `EnterpriseRecord.key` outside the catalog (including internal keys), dangling `branchId`, and non-null `deletedAt` without a RESTORE audit event for that entity. |

### Executed audit result

Command: `bun run test:data:integrity` (`node tests/data-integrity-audit.mjs`, cwd
`restaurant-pos`). Exit code **0 (pass)**; raw output is recorded in
`docs/PHASE2_VERIFICATION_LOG.md`. The authoritative artifact is
`restaurant-pos/docs/DATA_INTEGRITY_AUDIT_RUN.json`, with
`generatedAt` **2026-11-23T02:14:26.018Z**.

| Metric | Final value |
|---|---:|
| Checks total | 14 |
| OK | 14 |
| Issues | 0 |
| Unavailable | 0 |
| Errors | 0 |
| Finding count | 0 |
| Fatal errors | 0 (`fatalErrors: []`) |

The run used `DATABASE_URL` (`urlConfigured: true`, provider reported as
`unspecified`) with the Prisma client from `node_modules/@prisma/client`; the
catalog reported `navKeyCount: 164`. No URL, username or password was printed.
The earlier smoke block reporting `DATABASE_URL/POSTGRES_URL is not configured;
no audit was executed` was historical (before URL configuration) and is
superseded by this executed 14/14 run; it is not the final result.

### Results â€” all 14 checks executed

| Check id | Status | Count | Evidence / notes from the authoritative JSON |
|---|---|---:|---|
| `orders.missingReferences` | OK | 0 | `missingRequiredRelation: 0`, `danglingBranch: 0`, `danglingCustomer: 0`, `danglingCreatedBy: 0`. Branch is required; customer/creator are nullable and reported only when dangling. |
| `orderItems.missingReferences` | OK | 0 | `missingOrder: 0`, `missingMenuItem: 0`. |
| `payments.referencesAndOverpayment` | OK | 0 | `missingOrder: 0`, `amountExceedsOrderTotal: 0`. |
| `payments.duplicateActiveIdempotencyKeys` | OK | 0 | `duplicateKeys: 0`, `duplicateRows: 0`; active = not expired and not REVOKED/EXPIRED/FAILED/CANCELLED, grouped by case-folded key across scopes. |
| `refunds.referencesAndOverpayment` | OK | 0 | `missingOrder: 0`, `amountExceedsPaymentTotal: 0`, `refundOrdersWithoutPayments: 0`. |
| `kitchenTickets.missingOrder` | OK | 0 | No missing or dangling `orderId`. |
| `inventory.referencesAndNegativeQuantity` | OK | 0 | `missingIngredient: 0`, `missingBranch: 0`, `negativeQuantity: 0`. |
| `ingredientBatches.expiredPositiveAndMissingIngredient` | OK | 0 | `expiredButPositive: 0`, `missingIngredient: 0`. |
| `purchaseOrderItems.missingReferences` | OK | 0 | `missingPurchaseOrder: 0`, `missingIngredient: 0`. |
| `stockAdjustments.missingReferences` | OK | 0 | `missingIngredient: 0`, `missingBranch: 0`. |
| `users.missingRoleOrBranchAndDuplicateEmails` | OK | 0 | `missingRole: 0`, `danglingBranch: 0`, `duplicateEmails: 0`; `blankBranch: 1` is fully explained by `globalBranchByDesign: 1` (superadmin/owner global rows), `unexpectedBlankBranch: 0`. |
| `roles.permissionKeysUnknown` | OK | 0 | `rolePermissionRowsWithMissingPermission: 0`, `permissionRowsWithUnknownKey: 0`, `unknownKeys: []`. Known keys include both permission graphs, catalog keys, wildcard `*` and documented legacy aliases from `LEGACY_PERMISSION_MAP`; the reserved `superadmin` role sentinel is exempt from permission-registry parity. |
| `auditLogs.missingActor` | OK | 0 | 12 actor-required actions checked; `missingOrDanglingActorOnRequiredAction: 0`, `danglingActorOnAnyAction: 0`. |
| `enterpriseRecords.catalogBranchAndRestore` | OK | 0 | `unknownCatalogKey: 0`, `danglingBranch: 0`, `deletedWithoutAuditRestoreEvent: 0`; `catalogKeyCount: 164`. The separate registry parity contract covers these 164 navigation keys plus the internal `themeProfiles` resource key. |

### Corroborating gate evidence

| Gate | Result | Evidence |
|---|---|---|
| Enterprise coverage contract | 8/8 pass | `bun run test:enterprise:coverage`; asserts catalog/permission parity including legacy aliases and the `superadmin` sentinel exemption. |
| Locale parity | Pass | `bun i18n:audit`; catalogs match, interpolation placeholders verified. |
| Phase 2 verification log | Pass | Same 14-check summary (14 total, 14 OK, 0 issues/unavailable/errors, `findingCount: 0`) captured at 2026-11-23T02:25:59.357Z. This later log capture has identical results to the authoritative JSON; the JSON timestamp above remains the final audit generation time. |

### Residual limitations

- This is a read-only snapshot of the configured database (provider reported as
  `unspecified`), not a live/production data certification.
- The result covers the 14 implemented checks; it does not prove the absence of
  every possible domain-level anomaly outside those checks.
- No records were inserted, reset or truncated to make a check pass. Genuine
  gaps remain visible as honest empty states in the UI.
- `UNAVAILABLE` remains the expected outcome if a schema model has not landed;
  no check returned `UNAVAILABLE` or `ERROR` in this run.
- Permission parity accounted for legacy aliases and global superadmin/owner
  users with blank `branchId`; these are informational by design, not findings.

