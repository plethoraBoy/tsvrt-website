# Testing matrix

Run all local checks from `restaurant-pos/` with `npx --yes pnpm@10.15.0` if pnpm is not installed globally.

## Automated by default

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm i18n:audit
```

`pnpm test` aggregates the shared business-logic, validation, configuration, hardware, receipts,
POS-core, web, desktop, and backend suites. Backend tests share a seeded SQLite database and run with
`fileParallelism: false`; the test DB is recreated by `backend/tests/setup/test-db.ts`.

### Targeted suites

```bash
pnpm --filter @restaurant-pos/backend test
pnpm --filter @restaurant-pos/web test
pnpm --filter @restaurant-pos/desktop test
pnpm --filter @restaurant-pos/receipts test
pnpm --filter @restaurant-pos/hardware test
pnpm --filter @restaurant-pos/pos-core test
```

Backend coverage includes money/GST, permissions, auth rotation, order deduction, cancellation and
refund stock reversal, HTTP-level refund idempotency (Nest and Express), Tampered-key rejection, and
Tamil PDF font embedding. Web coverage includes POS, menu, tables, reports, inventory, KDS, customer/
staff, offline queue, i18n usage, and accessibility/layout behavior.

## Live workflow test

Start the backend, then run:

```bash
POS_E2E_BASE_URL=http://127.0.0.1:4000 pnpm test:workflow
```

The test is skipped when `POS_E2E_BASE_URL` is unset. It exercises login → order → kitchen → bill →
payment → inventory → analytics against real database records.

## Browser KDS synchronization

With both web (`:3000`) and backend (`:4000`) running:

```bash
POS_WEB_BASE_URL=http://127.0.0.1:3000 POS_E2E_BASE_URL=http://127.0.0.1:4000 pnpm --filter @restaurant-pos/tests test:kds
```

The multi-client test is skipped unless both URLs are set. It requires Playwright browsers to be
installed (`pnpm --filter @restaurant-pos/tests exec playwright install chromium` on a fresh machine).

## Security and operations

```bash
AUDIT_LEVEL=high pnpm security:audit
pnpm backup:db
```

`security:audit` wraps `pnpm audit --audit-level=<level>` and fails on findings at or above the
threshold. `backup:db` creates timestamped SQLite or PostgreSQL dumps in `backups/`. See
`SECURITY.md` for release requirements.

## Platform artifacts

| Target | Command | Host limitation |
| --- | --- | --- |
| Web standalone | `pnpm --filter @restaurant-pos/web start` | None |
| Windows installer | `pnpm --filter @restaurant-pos/desktop build:win` | Windows host verified |
| macOS installer | `pnpm --filter @restaurant-pos/desktop build:mac` | Must run on macOS |
| Linux installer | `pnpm --filter @restaurant-pos/desktop build:linux` | Must run on Linux |
| Android bundle | `pnpm --filter @restaurant-pos/mobile build` | `expo export` verified |
| EAS APK/AAB/IPA | `pnpm --filter @restaurant-pos/mobile build:production` | Requires Expo account and cloud build |
| Device / emulator | Expo Go or native runtime | Not available in this environment |

## Environment-dependent acceptance

The following require external services or hardware and are not claimed by local automated runs:

- PostgreSQL 15+ migration deployment and seed on a real server.
- macOS/Linux desktop installer smoke tests and packaged Windows runtime against a live backend.
- EAS Android/iOS artifacts and physical-device appearance tests.
- Real printer, scanner, cash drawer, customer display, and kitchen printer compatibility.

See `DEVELOPMENT_CHECKLIST.md` for the current verified/unverified status.
