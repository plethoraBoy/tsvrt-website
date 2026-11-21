import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const workspaceRoot = fileURLToPath(new URL("../../", import.meta.url));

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
      { source: "/api/:path*", destination: "http://localhost:4000/api/:path*" },
      { source: "/socket.io/:path*", destination: "http://localhost:4000/socket.io/:path*" },
    ];
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
