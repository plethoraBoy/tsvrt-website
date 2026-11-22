import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const workspaceRoot = fileURLToPath(new URL("../../", import.meta.url));

// Server-side rewrite target. NEXT_PUBLIC_API_BASE_URL is a browser-relative
// path ("/api") and cannot be used as a rewrite destination, so deployments
// must provide the backend origin explicitly. Localhost remains the dev default.
const backendOrigin = (process.env.BACKEND_ORIGIN ?? "http://localhost:4000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  output: "standalone",
  outputFileTracingRoot: workspaceRoot,
  turbopack: { root: workspaceRoot },
  transpilePackages: [
    "@restaurant-pos/api-client",
    "@restaurant-pos/business-logic",
    "@restaurant-pos/configuration",
    "@restaurant-pos/shared",
    "@restaurant-pos/types",
    "@restaurant-pos/ui",
    "@restaurant-pos/validation",
  ],
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${backendOrigin}/api/:path*` },
      { source: "/socket.io/:path*", destination: `${backendOrigin}/socket.io/:path*` },
    ];
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
