# Installation

The repository pins Yarn 4.18.1 through Corepack. Enable it once as shown below, then run the
commands from `restaurant-pos/`.

## Corepack / Yarn 4.18.1

```bash
corepack enable
corepack prepare yarn@4.18.1 --activate
```

## Local development (SQLite demo)

```bash
cd restaurant-pos
cp .env.example .env
yarn install
yarn prisma:generate
yarn prisma:migrate
yarn prisma:seed
yarn dev
```

Web: http://localhost:3000. Backend: http://localhost:4000. Swagger: http://localhost:4000/docs.
Demo login: `admin@pos.com` / `password123`.

Staff may also sign in with a username. Seeded usernames are `admin`, `manager`, `cashier`, `waiter`,
`kitchen`, and `inventory`. Add or edit usernames and passwords from the Staff screen.

### Password reset email

The "Forgot password?" flow emails a 6-digit code through Gmail SMTP. Set these values in `.env`:

```bash
GMAIL_USER="your-address@gmail.com"
GMAIL_PASS="your-16-character-app-password"
MAIL_FROM="Restaurant POS <your-address@gmail.com>"
```

Use a Google **App Password** (not the account password). Without these values the reset endpoint
still responds generically, but no email is delivered.

The active `backend/prisma/schema.prisma` is SQLite for local development and automated tests.
Seeded data is demo-only; never use it in production.

## PostgreSQL production

SQLite migration SQL in `backend/prisma/migrations/` and `database/migrations/` is not portable to
PostgreSQL. For a real PostgreSQL deployment:

1. Provision PostgreSQL 15+ and create the database/user.
2. Keep `backend/prisma/schema.prisma` authoritative (SQLite provider, `Decimal` money) and use
   `database/schema.postgres.prisma` only as an archived PostgreSQL provider reference when planning a
   provider change. Do not copy it over the active schema without a reviewed migration and a verified
   backup; see `backend/prisma/README.md` and `database/README.md`.
3. Set `DATABASE_PROVIDER=postgresql`, `DATABASE_URL=postgresql://...`, and strong distinct values for
   `JWT_SECRET` and `JWT_REFRESH_SECRET`.
4. Against an empty database, generate the initial PostgreSQL migration with
   `yarn workspace @restaurant-pos/backend exec prisma migrate dev --name init`, review it, and commit
   the generated migration. The repository's existing `migration.sql` files are SQLite-flavoured.
5. For additive migrations that include a `migration.postgres.sql` file (for example menu scheduling
   and branch pricing), apply the PostgreSQL files in timestamp order with `psql -f` before starting
   the API. Use `prisma migrate deploy` only with a PostgreSQL-generated migration history.
6. In CI/CD use `yarn workspace @restaurant-pos/backend exec prisma migrate deploy` against that
   PostgreSQL migration history.
7. Seed only a fresh demo environment with `yarn prisma:seed`; production data must not be seeded.
8. Build and start with `yarn build`, `yarn workspace @restaurant-pos/backend start`, and
   `yarn workspace @restaurant-pos/web start`.

PostgreSQL migration execution against a live server is still pending final acceptance.

## Mobile

See `apps/mobile/README.md`. Start Metro with:

```bash
yarn workspace @restaurant-pos/mobile start
```

EAS builds require an Expo account:

```bash
yarn workspace @restaurant-pos/mobile build:development
yarn workspace @restaurant-pos/mobile build:preview
yarn workspace @restaurant-pos/mobile build:production
```

## Desktop

See `apps/desktop/README.md`. Windows installer:

```bash
yarn workspace @restaurant-pos/desktop build:win
```

Artifacts are written to `apps/desktop/dist-installers/`. Set `POS_UPDATE_URL` for a real release
feed; local builds default to `http://localhost:4000/updates`.
