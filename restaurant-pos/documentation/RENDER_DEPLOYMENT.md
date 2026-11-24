# Render deployment — five API services + frontend

The root `render.yaml` Blueprint deploys the POS backend as **five independent
Web Services** that share one Render Postgres database:

| Service | `API_SERVICE` | Owns |
| --- | --- | --- |
| `skyview-all-api` | `all` | **Every backend API** — for mobile/desktop clients that use one base URL |
| `skyview-core-api` | `core` | `/api/auth`, `/api/users`, `/api/roles`, `/api/permissions`, `/api/branches`, `/api/settings` |
| `skyview-catalog-api` | `catalog` | `/api/menu-items`, `/api/categories`, `/api/menu-csv`, `/api/ingredients`, `/api/inventory`, `/api/recipes`, `/api/waste` |
| `skyview-orders-api` | `orders` | `/api/orders`, `/api/payments`, `/api/invoices`, `/api/kitchen`, `/api/floors`, `/api/reservations`, `/api/pos-drafts` |
| `skyview-analytics-api` | `analytics` | `/api/reports`, `/api/customers`, `/api/loyalty`, `/api/audit`, `/api/enterprise`, `/api/integrations`, `/api/automation` |

All five run the same build and the same Express gateway; the `API_SERVICE`
environment variable selects which Nest modules are loaded
(`backend/src/nest/app.module.ts`). Socket.IO is hosted by the **core** service.

## 1. Permissions you need before deploying

**GitHub / Git provider**
- Connect the repo that contains `render.yaml` at its root.
- Authorize Render's GitHub integration for that repository (read access to
  contents + webhooks for automatic deploys). For an organisation repo, the
  Render GitHub App must be installed on the repo by an org admin.
- The Blueprint pins `branch: main`, so push your changes to `main` first.

**Render workspace**
- Use an account that can create Web Services and a Postgres database.
- `sync: false` variables (`CORS_ORIGIN`) are prompted for during Blueprint
  setup; only someone with environment-variable access can fill or change them.
- JWT secrets live in the shared `skyview-api-secrets` environment group with
  `generateValue: true`. All five services must use the **same** secrets or a
  token minted by one service will be rejected by another. Do not paste the
  `.env` values into Render.

**Database network access**
- Services and Postgres must be in the **same region** (`singapore` in the
  Blueprint). The Internal Database URL only resolves inside Render's network.
- Keep the Postgres IP allow list open, or add the IPs of any external clients
  (your local machine, a DB GUI). An empty list blocks all external access.

## 2. Deploy

1. Push `render.yaml`, `backend/src/nest/app.module.ts` and
   `apps/web/next.config.ts` to `main`.
2. Render Dashboard → **New → Blueprint** → select the repo → select
   `render.yaml` at the repo root → **Apply**.
3. Review the five services and the database, then fill in `CORS_ORIGIN` for
   each service when prompted. Use your **frontend origin**, for example:
   `https://pos.example.com` (comma-separate multiple origins). Never use
   `http://localhost` in production — your config rejects it at startup.
4. Wait for all five builds. Each starts with:
   ```
   node dist/gateway.js
   ```
5. **Database schema (first deploy only).** The committed
   `backend/prisma/migrations` are SQLite-flavoured and cannot be applied to
   Postgres (`documentation/INSTALLATION.md:49-51`). Pick one:
   - Clean: locally back up and clear `backend/prisma/migrations`, point
     `DATABASE_URL` at the empty Render Postgres (External URL), run
     `corepack yarn workspace @restaurant-pos/backend exec prisma migrate dev --name init`,
     review and commit the new migration. Then run
     `prisma migrate deploy` once against Render (Shell/one-off job).
   - Quick demo: run `prisma db push --skip-generate` once against the empty
     Render database. No migration history, but the schema is created.
6. Verify each service:
   - `https://<service>.onrender.com/health` → `{"status":"ok"}`
   - `https://<service>.onrender.com/docs` → Swagger UI (Swagger is enabled)
   - e.g. `https://skyview-orders-api.onrender.com/api/orders` → `401` without
     a token (correct), not `404` (wrong service).

## 3. Connect the frontend

The Next.js web app calls one same-origin `/api` path; its rewrites now route
each prefix to the owning service (`apps/web/next.config.ts`). Set these on the
**web** deployment:

```bash
BACKEND_ORIGIN=https://skyview-core-api.onrender.com
CORE_API_ORIGIN=https://skyview-core-api.onrender.com
CATALOG_API_ORIGIN=https://skyview-catalog-api.onrender.com
ORDERS_API_ORIGIN=https://skyview-orders-api.onrender.com
ANALYTICS_API_ORIGIN=https://skyview-analytics-api.onrender.com
NEXT_PUBLIC_API_BASE_URL=/api
NEXT_PUBLIC_SOCKET_URL=wss://skyview-core-api.onrender.com
```

And set `CORS_ORIGIN` on **all five** backend services to the deployed web
origin (plus any mobile-web origin you use).

Mobile and desktop clients use a single base URL from `@restaurant-pos/api-client`.
Point them at the `skyview-all-api` service (it exposes every endpoint):

```bash
EXPO_PUBLIC_API_BASE_URL=https://skyview-all-api.onrender.com/api
EXPO_PUBLIC_SOCKET_URL=wss://skyview-all-api.onrender.com
```

## 4. Post-deploy checklist

- [ ] All five `/health` endpoints return `{"status":"ok"}`
- [ ] Login works through the web app (`/api/auth/login` → core service)
- [ ] Menu screen loads (`/api/menu-items` → catalog service)
- [ ] Placing an order works (`/api/orders` → orders service)
- [ ] Reports load (`/api/reports` → analytics service)
- [ ] `/api/socket.io` handshake succeeds (core service)
- [ ] Browser console has no CORS or 404 errors

## Notes

- Every Web Service is billed separately. The paid `0.5c-512mb` plan is used
  because free services sleep, cannot use one-off jobs, and free Postgres
  expires after 30 days.
- Adding a new controller prefix requires updating both `SERVICE_MODULES` and
  `apiRouteGroups`.
- To go back to a single backend, point the web app only at `skyview-all-api`
  (leave the four per-service origins unset — everything falls back to
  `BACKEND_ORIGIN`) and delete the other four services from the Blueprint.
