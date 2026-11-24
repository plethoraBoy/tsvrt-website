import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const workspaceRoot = fileURLToPath(new URL("../../", import.meta.url));

// Server-side rewrite targets. NEXT_PUBLIC_API_BASE_URL is a browser-relative
// path ("/api") and cannot be used as a rewrite destination, so deployments
// must provide the backend origins explicitly. Localhost remains the dev default
// and every per-service origin falls back to BACKEND_ORIGIN when not set.
// Production builds default to the deployed Render API; local dev keeps the
// local gateway. An explicit BACKEND_ORIGIN always wins.
const defaultBackendOrigin =
  process.env.NODE_ENV === "production"
    ? "https://skyview-all-api.onrender.com"
    : "http://localhost:4000";
const backendOrigin = (process.env.BACKEND_ORIGIN ?? defaultBackendOrigin).replace(/\/+$/, "");

const normalizeOrigin = (value: string | undefined, fallback: string) =>
  (value?.trim() || fallback).replace(/\/+$/, "");

const coreOrigin = normalizeOrigin(process.env.CORE_API_ORIGIN, backendOrigin);
const catalogOrigin = normalizeOrigin(process.env.CATALOG_API_ORIGIN, backendOrigin);
const ordersOrigin = normalizeOrigin(process.env.ORDERS_API_ORIGIN, backendOrigin);
const analyticsOrigin = normalizeOrigin(process.env.ANALYTICS_API_ORIGIN, backendOrigin);

/**
 * Route prefixes owned by each deployed API service. These mirror the
 * API_SERVICE module split in backend/src/nest/app.module.ts. Keep the list in
 * sync whenever a controller prefix is added or moved.
 */
const apiRouteGroups = [
  {
    origin: coreOrigin,
    prefixes: ["auth", "users", "roles", "permissions", "branches", "settings"],
  },
  {
    origin: catalogOrigin,
    prefixes: [
      "menu-items",
      "categories",
      "menu-csv",
      "ingredients",
      "inventory",
      "recipes",
      "waste",
    ],
  },
  {
    origin: ordersOrigin,
    prefixes: [
      "orders",
      "payments",
      "invoices",
      "kitchen",
      "floors",
      "reservations",
      "pos-drafts",
    ],
  },
  {
    origin: analyticsOrigin,
    prefixes: [
      "reports",
      "customers",
      "loyalty",
      "audit",
      "enterprise",
      "integrations",
      "automation",
    ],
  },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  // Socket.IO negotiates on "/socket.io/". Next.js would otherwise 308 that to
  // "/socket.io" before rewrites run, which breaks the WebSocket handshake.
  skipTrailingSlashRedirect: true,
  output: "standalone",
  outputFileTracingRoot: workspaceRoot,
  turbopack: { root: workspaceRoot },
  transpilePackages: [
    "@restaurant-pos/api-client",
    "@restaurant-pos/brand",
    "@restaurant-pos/business-logic",
    "@restaurant-pos/configuration",
    "@restaurant-pos/shared",
    "@restaurant-pos/types",
    "@restaurant-pos/ui",
    "@restaurant-pos/validation",
  ],
  async rewrites() {
    return {
      beforeFiles: [
        // Socket.IO negotiates on the bare "/socket.io" path. It must be
        // proxied before Next.js resolves its own 404/route tree. The core
        // service is the socket host; set BACKEND_ORIGIN to its URL.
        { source: "/socket.io", destination: `${backendOrigin}/socket.io`, locale: false },
        { source: "/socket.io/", destination: `${backendOrigin}/socket.io/`, locale: false },
        { source: "/socket.io/:path*", destination: `${backendOrigin}/socket.io/:path*`, locale: false },
        // Alias without a dot so Next's file-like path handling cannot swallow
        // the bare handshake URL. The browser client uses this path.
        { source: "/socketio", destination: `${backendOrigin}/socket.io`, locale: false },
        { source: "/socketio/:path*", destination: `${backendOrigin}/socket.io/:path*`, locale: false },
        // Split-API routing. Specific prefixes are matched before the
        // catch-all below, so each request reaches the service that owns it.
        ...apiRouteGroups.flatMap(({ origin, prefixes }) =>
          prefixes.flatMap((prefix) => [
            { source: `/api/${prefix}`, destination: `${origin}/api/${prefix}`, locale: false as const },
            {
              source: `/api/${prefix}/:path*`,
              destination: `${origin}/api/${prefix}/:path*`,
              locale: false as const,
            },
          ]),
        ),
      ],
      afterFiles: [
        // Fallback for any endpoint not listed above (useful when running the
        // unsplit "all" service locally).
        { source: "/api/:path*", destination: `${backendOrigin}/api/:path*` },
      ],
    };
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
