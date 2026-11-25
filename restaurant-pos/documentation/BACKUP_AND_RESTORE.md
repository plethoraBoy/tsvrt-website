# Backup and restore — Supabase PostgreSQL → Cloudflare R2

This is the authoritative backup procedure. It replaces the older local-only `yarn backup:db` as the disaster-recovery path. `yarn backup:db` remains useful for a quick local dump.

## 1. What is backed up

A PostgreSQL **custom-format** dump of the live Supabase database via `pg_dump`, including all 57 domain models (orders, payments, refunds, inventory, audit, users, settings, automation, enterprise), compressed with gzip, encrypted with AES-256-GCM, and hashed with SHA-256. No credential, connection string or customer PII is written into metadata.

## 2. R2 bucket layout

```
skyview-pos-backups/
├── database/
│   ├── daily/YYYY/MM/DD/skyview-pos-daily-YYYYMMDD.sql.gz.enc
│   ├── weekly/YYYY/MM/DD/skyview-pos-weekly-YYYY-Www.sql.gz.enc
│   ├── monthly/YYYY/MM/01/skyview-pos-monthly-YYYYMM.sql.gz.enc
│   └── manual/YYYY/MM/DD/skyview-pos-manual-<timestamp>.sql.gz.enc
├── files/
│   ├── receipts/        # reserved for future document storage
│   ├── invoices/
│   ├── product-images/
│   └── documents/
└── metadata/
    ├── checksums/<name>.json
    ├── backup-logs/<name>.log.json
    └── restore-reports/<name>.json
```

Retention: **daily 7**, **weekly 4**, **monthly 6**, **manual until deleted manually**. Retention removes only the oldest objects after the newest valid ones are kept; the latest backup is never deleted.

## 3. Required secrets

Set these in GitHub Actions (Settings → Secrets and variables → Actions), never in source:

| Secret | Purpose |
|---|---|
| `SUPABASE_DB_URL` | Session/direct connection (port 5432, no `pgbouncer=true`) |
| `R2_ACCOUNT_ID` | Cloudflare account id |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | Least-privilege R2 token (object read/write/list on `skyview-pos-backups` only) |
| `R2_BUCKET_NAME` | `skyview-pos-backups` |
| `BACKUP_ENCRYPTION_KEY` | `openssl rand -base64 32` — store the same value in your password manager |
| `BACKUP_NOTIFY_WEBHOOK` | Optional alert webhook for success/failure |

R2 client uses only Node built-ins (SigV4 with `node:crypto` + `fetch`), so no dependency install is needed in CI.

## 4. Schedule

`.github/workflows/backup.yml` runs:

- Daily 02:15 UTC — `daily`
- Weekly Sunday 02:45 UTC — `weekly`
- Monthly 1st 03:15 UTC — `monthly`
- Manual `workflow_dispatch` with a `kind` selector

A workflow-level concurrency group prevents overlapping runs. A repeated daily/weekly/monthly run for the same period is a **no-op** (idempotent) unless `--force` is used.

## 5. Manual execution

From `restaurant-pos/`:

```bash
# Crypto round-trip smoke test (no DB/R2 access)
node scripts/backup-postgres-r2.mjs --self-test

# Real backup (requires secrets in the environment)
node scripts/backup-postgres-r2.mjs --kind daily
node scripts/backup-postgres-r2.mjs --kind manual --force
```

The script fails closed if `pg_dump` is missing, `DIRECT_URL` points at a pooler, the encrypted object's checksum differs after upload, or metadata cannot be written. Any failure produces a non-zero exit, a GitHub step summary, and a webhook alert.

## 6. Restore drill

See `documentation/DISASTER_RECOVERY.md`. Quick verification without touching any database:

```bash
node scripts/restore-postgres.mjs --kind daily --verify-only
```

Full restore into a **separate** database:

```bash
node scripts/restore-postgres.mjs --kind daily --target-url postgresql://user:pass@test-host:5432/skyview_restore --yes
```

The restore script refuses a target whose host/port/database matches `DIRECT_URL`, `SUPABASE_DB_URL` or `DATABASE_URL` unless `ALLOW_PRODUCTION_RESTORE=true` is explicitly set. That switch exists only for a separately approved production recovery, never for routine drills.

## 7. Guarantee limits

- Supabase Free does **not** guarantee automatic point-in-time recovery. Treat these R2 backups as the only recovery copy.
- Backups are encrypted at rest in R2 with a key that is **not** stored in R2 or GitHub. Losing `BACKUP_ENCRYPTION_KEY` means losing the backups.
- GitHub Actions artifacts are not backups; nothing relies on them.
- Verify the backup actually restores by doing a drill at least monthly and after every schema migration.
