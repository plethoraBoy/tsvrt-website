# SKYVIEW POS — API and shared contracts

These contracts were frozen before parallel implementation. Backend is authoritative; clients must not duplicate business calculations or authorization decisions.

## Authentication and identity

- Login returns `{ accessToken, refreshToken, user: { id, email, role, permissions[] } }`.
- Permission keys are `string[]` and originate from Role Management data enforced on the backend.
- Refresh tokens rotate; access tokens are bearer tokens.
- Production requires distinct, high-entropy `JWT_SECRET` and `JWT_REFRESH_SECRET`.
- Staff/user creation requires an explicit `password` of at least 8 characters. No default or placeholder password is accepted.

## Authorization and branch scoping

- `branchId` is resolved server-side from the authenticated context for branch-bound users.
- Caller-supplied `branchId` and actor IDs on reports, exports, inventory, batches and users are ignored.
- Cross-branch invoice/receipt/PDF access returns `404` to avoid enumeration.
- Admin routes require superadmin; web admin links use the same predicate.
- Non-admin attendance is limited to the authenticated user; non-admin shift creation uses the JWT subject.

## Money, orders and payments

- Backend derives prices from persisted menu/add-on data; client prices are advisory only.
- Order status transitions are enforced by a server-side state machine; paid orders cannot be cancelled.
- Payments require an `Idempotency-Key` header (UUID). Replays return the original response; durable rows and cache entries expire together.
- Outstanding-balance caps and overpayment rejection are server-side.
- Invoice tax is derived from the persisted order breakdown.

## Validation

- High-risk write routes use Zod allowlists and strip unknown fields rather than assigning them to Prisma models.
- Invalid typed payloads return validation errors instead of reaching the database.
- Empty JSON bodies on write routes return `400` unless the route is explicitly body-optional.

## Realtime and sockets

- Socket authentication accepts `auth.token` or `Authorization` only.
- Query-string tokens (`?token=`) are rejected.
- CORS origins are explicit and comma-separated; localhost fallbacks are rejected in production.

## Inventory and loyalty

- Inventory adjust/set/batch operations resolve branch and actor server-side.
- Loyalty redemption checks and decrements the balance in one conditional transaction.

## Audit

- Audit event shape: `{ id, actorId, module, action, recordId, before, after, status, createdAt }`.
- Destructive actions require confirmation and produce audit records.
- Audit records are read-only to clients and surfaced through page-specific module views plus a global activity explorer.

## Theme and component studio

- Versioned theme config: `{ version, global, components }`.
- `/theme-builder` redirects to `/theme-designer`; the unified workspace includes General Theme Settings, Component Preview Studio and the preset library.
- Toast settings remain inside Feedback Components; no separate Toast Builder.
- Component override tokens are namespaced per component so editing one component does not alter another.
- Single mode-authority API exported from `apps/web/src/store/themeStore.ts`:

```ts
useThemeModeAuthority()
// { preference, resolvedMode, setPreference, applyPreference }
```

- Shell controls consume this hook; they do not read builder appearance or write `data-theme` directly.
- Strict import validation: invalid/wrong-shape payloads fail closed and leave persisted theme state unchanged.

## Automation and workflows

- Workflow rules are tenant/branch-scoped configuration records. Non-admin callers can only read and mutate rules for their JWT branch; cross-branch access returns `403`.
- Rule shape: `{ id, name, description, trigger, conditions, actions, enabled, branchId, createdById, createdAt, updatedAt }`.
- Supported triggers are `LOW_STOCK`, `EXPIRY_SOON`, `KITCHEN_DELAY`, `DRAFT_SYNC`. Supported safe actions are `AUDIT_EVENT` and `RETRY_FAILED_JOB`. Unknown trigger/action values are rejected by Zod.
- Rule evaluation reads real persisted operational data; it returns `{ matched, details }` and never fabricates records.
- `POST /api/automation/rules/:id/run` creates a `WorkflowRun` record with `{ id, ruleId, status, matched, details, error, actorId, createdAt, finishedAt }`.
- Manual run and scheduler execution share the same service; retries act only on failed runs and are audit-recorded.
- Approvals: `GET/POST /api/automation/approvals`, `POST /api/automation/approvals/:id/decide` with `{ decision: APPROVE|REJECT, comment? }`. Only users with `approvals.manage` can decide; `settings.manage` implies it in the backend permission graph.
- Scheduled tasks: `GET/POST/PUT/DELETE /api/automation/scheduled-tasks`; fields `{ id, name, ruleId, cadence, nextRunAt, enabled, lastRunAt, lastStatus }`. `POST /:id/run` executes the linked rule now.
- Execution history: `GET /api/automation/runs` accepts optional `status` and `branchId`; `POST /api/automation/runs/:id/retry` retries only failed runs and is audit-recorded. Both routes are branch-scoped and require `settings.view` / `settings.manage` respectively.

## Integrations and connectivity

- Integration connections are secret-free at the API boundary: `{ id, provider, displayName, enabled, status, endpoint?, secretRef?, lastSyncAt?, lastError?, branchId, createdAt, updatedAt }`.
- `secretRef` stores only the name of an environment variable; values and private keys are never returned or accepted through the API.
- Supported providers: `PAYMENT_GATEWAY`, `WHATSAPP`, `ONLINE_ORDERING`, `DELIVERY_PLATFORM`, `ACCOUNTING`, `TAX`, `EMAIL_SMS`, `WEBHOOK`.
- `GET /api/integrations/status` remains the secret-free environment/framework status endpoint.
- `GET/POST/PUT/DELETE /api/integrations/connections` manage connection metadata with branch scoping and audit records.
- `POST /api/integrations/connections/:id/sync` records a real sync attempt and updates `lastSyncAt` / `lastError`; it does not fake provider delivery.
- `GET /api/integrations/logs` returns real integration audit events with `{ id, provider, event, status, message, actorId, createdAt }`.
- Webhook endpoints verify HMAC signatures and event IDs before acknowledging; accepted and rejected events are audit-recorded.

## Database and operations

- Local SQLite uses `DATABASE_URL=file:./dev.db`.
- Backend runtime prefers `POSTGRES_URL` when `DATABASE_PROVIDER=postgresql|postgres`.
- Prisma CLI/migrate still reads `DATABASE_URL`; PostgreSQL production deployment needs a generated client from `database/schema.postgres.prisma`, correct CLI env mapping and a clean-database migration verification.
- Backups use `PGPASSWORD` rather than credentials in `pg_dump` argv; SQLite prefers `VACUUM INTO`.

## Enterprise 164-item coverage contract (Phase 2)

- `packages/shared/src/enterpriseCatalog.ts` is the single source of truth for the 164-item navigation/resource catalog. It contains exactly 164 entries across 13 sections: 68 existing surfaces, 1 action, 39 generic resources, 46 reports, and 10 system surfaces.
- New web surfaces use `/enterprise/<kebab-case-key>`. Existing routes are reused where the feature is already implemented; the catalog records the canonical route rather than creating duplicate pages.
- Backend exposes an explicit allowlisted registry mirroring the shared keys. Unknown resource/report/system keys return `404`; no arbitrary table or model names are accepted from clients.
- Resource API:
  - `GET /api/enterprise/resources/:key` — `{ items, total, page, pageSize, descriptor }`; supports `branchId`, `status`, `search`, `from`, `to`, `page`, `pageSize`.
  - `GET /api/enterprise/resources/:key/:id`, `POST /api/enterprise/resources/:key`, `PATCH /api/enterprise/resources/:key/:id`, `DELETE /api/enterprise/resources/:key/:id` (soft archive).
  - `POST /api/enterprise/resources/:key/:id/restore` restores an archived record and is audited.
- Report API: `GET /api/enterprise/reports/:key` — `{ reportKey, period, branchId, rows, summary }`. Values are computed from persisted operational tables and enterprise records; no sample data.
- System API: `GET /api/enterprise/system/:key` — `{ key, status, generatedAt, sections }`; reads real runtime/database/filesystem/config state and never returns secrets or connection strings.
- All new endpoints resolve effective permissions from Role Management, enforce branch isolation for branch-bound users, validate bodies with Zod, and write audit records with before/after values, actor, branch, reason, request id, and device metadata where available.
- `stockTransfers`, `cashMovement`, `expense`, `dayClosing`, `creditNote`, and similar workflow keys perform real transactional side effects through dedicated service handlers; unsupported workflow metadata never fabricates a success response.
- New permission keys `automation.view`, `automation.manage`, `integrations.view`, `integrations.manage`, and `approvals.manage` are registered in both shared and backend permission graphs; `settings.manage` implies all five.
- Internal resource key `themeProfiles` (not a navigation entry) uses the same enterprise resource contract with `settings.manage`; the Theme Designer persists shared profiles through it while retaining local user preference for light/dark/system.
- The catalog permission string `superadmin` is a reserved role sentinel, not a registered `Permission` row or `PERMISSIONS` key. Backend dynamic checks resolve it via `isSuperAdminRole(roleName)`; coverage tests exempt it from permission-registry parity while asserting every other catalog permission exists in both registries.
