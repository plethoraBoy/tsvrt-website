# SKYVIEW POS â€” Security audit

Branch: `repair/fork-hardening`.<br>
Scope: authentication, effective permissions from Role Management, page/action RBAC, branch isolation, validation allowlists, audit immutability, secret handling, idempotency, webhook verification and destructive confirmations.<br>
Baseline: read-only inspection before Phase 2 remediation. Status: **final local verification passed**; all 13 Phase 2 gates in `docs/PHASE2_VERIFICATION_LOG.md` exited 0. No deploy, push or live schema mutation was performed.

## Baseline controls confirmed

- Global Nest `JwtAuthGuard` and `PermissionsGuard` apply to API routes; page guards use `findNavEntryForPath` from the central navigation registry as a UX-only mirror.
- `resolveEffectivePermissions(prisma, roleId, roleName)` unions the static role matrix with persisted `RolePermission` rows and strips admin-only grants from non-superadmins.
- ADMIN-only permissions are rejected before DB resolution; `superadmin` is a role sentinel resolved through `isSuperAdminRole(roleName)`, not a registered permission row.
- `scopedBranchId()` and `assertBranchAccess()` pin branch-bound users to their JWT branch in orders, kitchen, payments, inventory, users, reports, waste, drafts, automation and integrations.
- `parseBody()` uses Zod allowlists; `POST /api/payments` and `POST /api/payments/refund` require a valid UUID `Idempotency-Key` persisted via `IdempotencyKey`.
- Helmet/CSP, rate limiting, global `ValidationPipe({ whitelist: true, transform: true })`, empty-body guard and Decimal JSON serialization are configured at bootstrap.
- Password-reset OTPs, refresh tokens, webhook signatures and integration `secretRef` names are already handled without secret values in API responses.
- Backup script uses `PGPASSWORD` rather than credentials in `pg_dump` argv.

## Baseline gaps addressed in Phase 2

1. **Permission vocabulary drift:** `automation.view`, `automation.manage`, `integrations.view`, `integrations.manage` were missing from the permission registries while navigation used them; `approvals.manage` was backend-only. All five are now registered in both shared and backend graphs, with `settings.manage` implying them.
2. **No enterprise RBAC surface:** the new enterprise module resolves dynamic descriptor permissions through the same effective-permission resolver and enforces branch isolation for every resource, report and system surface.
3. **Audit coverage:** enterprise create/update/archive/restore/report/system actions write `AuditLog` rows with actor, branch, reason, request id, user agent and before/after snapshots.
4. **No arbitrary table access:** clients submit allowlisted catalog keys only. Unknown keys return `404`; no model/table name is accepted from request input.
5. **Secret leakage risk in system screens:** system endpoints return table counts, migration names, provider name, uptime/memory/latency, local backup file metadata and sanitized counts. They never return connection strings, passwords, tokens, secret values or raw stacks; the web workspace also suppresses fields whose names contain `url`, `password`, `secret` or `token`.
6. **Destructive UI actions:** resource archive/delete and Theme Designer reset/delete require explicit confirmation dialogs.
7. **Workflow claims:** only handlers with real transactional side effects report them. All other workflows report `sideEffects: "NONE"` rather than fabricating device, provider or payment success.

## Executed security checks â€” results

| Check | Evidence | Result |
|---|---|---|
| Permission/catalog coverage | `bun run test:enterprise:coverage`, gate 5 | **8/8 pass**. 164 entries / 13 ordered sections; 68/1/39/46/10 surfaces; every non-sentinel permission in both shared and backend graphs; `superadmin` exempted as a role sentinel; exact catalog â†” backend registry parity including internal `themeProfiles` |
| Backend enterprise API suite | `tests/enterprise-api.test.ts` inside gate 4 (`bun run test`) | **11/11 pass**. Includes cashier denial for resources/audit reports/system state, JWT-branch pinning, unknown-key 404 with no arbitrary table names, audit rows on resource lifecycle, secret-free system payloads, transactional stock transfer, finance workflow persistence and truthful `NONE` side effects |
| Dependency/design/i18n audits | Gates 8, 9 and 10 | All exit 0. `bun security:audit` printed `âž¤ YN0001: No audit suggestions`; `bun design:audit` pass; `bun i18n:audit` catalogs match |
| Data integrity | Gate 6 and `restaurant-pos/docs/DATA_INTEGRITY_AUDIT_RUN.json` | **14/14 OK, 0 findings**; includes 0 duplicate active idempotency keys, 0 missing audit actors, 0 unknown role-permission keys and 0 unknown enterprise catalog keys |
| Lint / typecheck | Gates 2 and 3 | Pass; 0 errors, 1 known non-blocking mobile warning |
| Transactional side effects | Gate 4 enterprise API tests + `enterprise-workflows.ts` | Implemented for stock transfer, stock count, cash movement and finance records; API suite verifies the stock transfer (both branch inventories), finance persistence and the `NONE` case |
| Web/backend production builds | Gates 12 and 13 | Pass; no build-time secret or type failure recorded |
| Payment/refund idempotency | `payments-idempotency-contract.test.ts` and web `paymentIdempotency.test.ts` in gate 4; frozen contract in `docs/API_CONTRACTS.md` | Pass for the recorded contract tests: UUID `Idempotency-Key` required, missing/malformed keys rejected, replays return the original result. No new live payment replay was executed in the Phase 2 log |
| Integration webhooks / secret refs | Frozen contract in `docs/API_CONTRACTS.md`; earlier live checks in `docs/FINAL_QA_REPORT.md` | Contract and prior evidence only: HMAC signature and event-ID verification before acknowledgement; connections accept `secretRef` names, never secret values; live routes previously returned 200. No new webhook regression was executed in this Phase 2 log |

## Controls confirmed by source and tests

| Control | Evidence |
|---|---|
| Backend-authoritative RBAC | `enterprise-authorization.ts` resolves descriptor permissions through `resolveEffectivePermissions`, rejects admin-only grants for non-superadmins and treats `superadmin` via `isSuperAdminRole`; UI `usePermissions()` is a UX-only mirror. Cashier-denial API test passed. |
| Branch isolation | `scopedBranchId()`/`assertBranchAccess()` plus enterprise context; API test pins branch-bound users to their JWT branch; data-integrity check reports 0 dangling enterprise branches. |
| Zod validation | Every enterprise route that takes a request body or query object in `enterprise.controller.ts` calls `parseBody(...)` with a key-derived schema; coverage and API suites pass. |
| Audit before/after | Enterprise create/update/archive/restore/report/system actions write `AuditLog` rows with actor, branch, reason, request id, user agent and before/after snapshots; API lifecycle test and audit-actor integrity check pass. |
| Idempotency keys | UUID `Idempotency-Key` for payments/refunds; 0 duplicate active keys in the read-only audit; contract tests pass. |
| No arbitrary table/model names | Allowlisted backend registry mirrors the 164-entry catalog; unknown keys return 404 (API test 6). |
| Secret-free system payloads | `enterprise-system.service.ts` redacts connection strings, credentials, tokens and raw stacks; API test 8 passes; web workspace also suppresses secret-like field names. |
| Destructive confirmations | Resource archive/delete and Theme Designer reset/delete use explicit confirmation dialogs; a live reservation delete dialog was recorded in `docs/FINAL_QA_REPORT.md`. |
| Truthful workflow side effects | Real transactional handlers only; all other descriptors report `sideEffects: "NONE"` (API test 11). |

## Residual risks and limitations

- **A full browser/permission sweep is still executing separately.** No browser-verified cashier UI result is claimed in this report. What is verified is API-level RBAC: the cashier-denial test passed and backend effective-permission resolution is authoritative.
- The responsive manifest gate exited 0 only for generation (`executed: false`, `visualPass: null`); it asserts no visual or device state.
- The workflow E2E gate exited 0 with its single test skipped in this run. Earlier live E2E evidence is recorded in `docs/FINAL_QA_REPORT.md` but was not re-executed here.
- Nest logged `ContextUtils` warnings about missing decorator metadata under `tsx`/esbuild for several handlers during test boot (including enterprise and integration controllers). Enterprise routes compensate with explicit `parseBody(...)` Zod validation; integration controllers use explicit `@Inject(...)`. The raw warnings remain in the verification log for follow-up.
- The security audit tool reported no suggestions, but no live production secret scan, penetration test or cloud configuration review was performed; secret-free behavior is verified at the API/contract level and by the system-payload test.
- PostgreSQL deployment remains blocked: the runtime honors `POSTGRES_URL`, Prisma CLI/migrate reads `DATABASE_URL`, and manual `migration.postgres.sql` files are not invoked by `prisma migrate deploy`. No live PostgreSQL migration was performed, so database-side security controls were exercised only against the local test database.
- Historical reports (`docs/ENGINEERING_REPORT.md`, `docs/FINAL_QA_REPORT.md`) contain pre-Phase-2 counts (for example backend 35/199 tests and 75 web pages). Current Phase 2 gate figures come from `docs/PHASE2_VERIFICATION_LOG.md`.

