# Restaurant POS & Management Ecosystem

A production-oriented, isolated restaurant POS platform built as a pnpm monorepo. The existing
website at the repository root is intentionally untouched; every file for this product lives under
`restaurant-pos/`.

## Current status

This repository is being rebuilt phase by phase. The checklist in
[`documentation/DEVELOPMENT_CHECKLIST.md`](documentation/DEVELOPMENT_CHECKLIST.md) is the source of
truth for what is implemented and verified. Do not treat a phase as complete until its build, tests,
and workflow checks pass.

## Capability highlights

- Next.js web POS/admin, Expo mobile client, and Electron desktop shell from one workspace
- NestJS REST API with PostgreSQL/Prisma, optional Redis, Socket.IO, RBAC, and Swagger
- GST-compliant invoices, EN/TA receipts (embedded Tamil PDF fonts), thermal output, and WhatsApp links
- Offline-first queues with IndexedDB/SQLite/desktop persistence and idempotent sync
- KDS station routing, table/floor management, inventory batches, loyalty, attendance, and report exports
- Exactly Light, Dark, or System appearance with no-flash persistence on every platform

## Target layout

```text
restaurant-pos/
├── apps/
│   ├── web/          Next.js App Router web POS and admin UI
│   ├── mobile/       Expo / React Native native Android and iOS clients
│   └── desktop/      Electron desktop shell with hardware bridge
├── backend/          NestJS REST API (Express adapter), Prisma, Socket.IO
├── database/         PostgreSQL/SQLite schema and migration references
├── packages/
│   ├── ui/           Web-only design system primitives
│   ├── shared/       Permissions, constants, EN/TA locale messages
│   ├── api-client/   Typed REST client with refresh rotation and idempotency
│   ├── validation/   Zod schemas shared by all clients and the API
│   ├── business-logic/ Money, GST, order totals, inventory, sync rules
│   ├── types/        Cross-platform domain contracts
│   ├── configuration/ Design tokens, API routes, appearance/locale enums
│   ├── hardware/     Printer, scanner, drawer, and display abstractions
│   └── receipts/     GST invoice, thermal, PDF, and WhatsApp document builders
├── documentation/    Architecture, API, database, operations guides
├── scripts/          Development and release helpers
├── tests/            End-to-end workflow and system tests
├── .env.example
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

## Prerequisites

- Node.js >= 20.19
- pnpm 10 (the repo declares `packageManager: pnpm@10.15.0`)
- PostgreSQL 15+ for production (SQLite is allowed for local development/testing)
- Optional Redis for cache/background jobs

Enable pnpm with Corepack if it is not installed globally:

```bash
corepack enable
corepack prepare pnpm@10.15.0 --activate
```

## Install

```bash
cd restaurant-pos
cp .env.example .env
pnpm install
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:seed
```

## Development

```bash
pnpm dev            # backend + web, in parallel
pnpm dev:web
pnpm dev:backend
pnpm dev:mobile
pnpm dev:desktop
```

Default URLs:

- Web: http://localhost:3000
- Backend: http://localhost:4000
- Swagger (Nest app): http://localhost:4000/docs

Development seed credentials:

```text
admin@pos.com / password123
```

Seed data is for development/demo only. Never use these credentials in production.

## Testing and builds

```bash
pnpm test           # shared packages, web, desktop, and backend suites
pnpm typecheck
pnpm build
pnpm i18n:audit     # EN/TA catalog parity and static web key usage
pnpm security:audit # dependency audit (AUDIT_LEVEL=high recommended)
```

The end-to-end workflow test is gated by a live API URL:

```bash
# with the backend running on port 4000
POS_E2E_BASE_URL=http://127.0.0.1:4000 pnpm test:workflow
```

Production web start uses the prepared standalone server:

```bash
pnpm --filter @restaurant-pos/web start
```

Individual platform build commands are documented in:

- [`documentation/INSTALLATION.md`](documentation/INSTALLATION.md)
- [`documentation/BUILD.md`](documentation/BUILD.md)
- [`apps/mobile/README.md`](apps/mobile/README.md)
- [`apps/desktop/README.md`](apps/desktop/README.md)

## Key design decisions

- **NestJS with the Express adapter** provides modular NestJS architecture while keeping Express-compatible middleware and semantics.
- **Money is integer minor units (paise) in shared logic** and `Decimal` in the production database schema. Floating point is never used as the authoritative financial representation.
- **GST is rule-driven** with CGST/SGST/IGST, inclusive/exclusive pricing, and decimal-safe allocation.
- **Appearance is exactly Light, Dark, or System.** No additional themes.
- **English and Tamil** are first-class locales supplied from `@restaurant-pos/shared`.
- **Offline operations** carry stable operation IDs and idempotency keys so retries cannot duplicate orders or payments.

## Documentation

- [Development checklist](documentation/DEVELOPMENT_CHECKLIST.md)
- [Architecture](documentation/ARCHITECTURE.md)
- [API](documentation/API.md)
- [Database](documentation/DATABASE.md)
- [Installation](documentation/INSTALLATION.md)
- [Build and release](documentation/BUILD.md)
- [Offline synchronization](documentation/OFFLINE.md)
- [Hardware integration](documentation/HARDWARE.md)
- [Security and operations](documentation/SECURITY.md)
- [Testing matrix](documentation/TESTING.md)

## Isolation guarantee

The existing website files (`app/`, `components/`, `lib/`, `public/`, root configs, and root
`package.json`) are not modified by this project. All POS code, dependencies, scripts, environment
configuration, and documentation are contained inside `restaurant-pos/`.
