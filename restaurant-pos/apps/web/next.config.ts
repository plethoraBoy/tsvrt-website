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
        // proxied before Next.js resolves its own 404/route tree.
        { source: "/socket.io", destination: `${backendOrigin}/socket.io`, locale: false },
        { source: "/socket.io/", destination: `${backendOrigin}/socket.io/`, locale: false },
        { source: "/socket.io/:path*", destination: `${backendOrigin}/socket.io/:path*`, locale: false },
        // Alias without a dot so Next's file-like path handling cannot swallow
        // the bare handshake URL. The browser client uses this path.
        { source: "/socketio", destination: `${backendOrigin}/socket.io`, locale: false },
        { source: "/socketio/:path*", destination: `${backendOrigin}/socket.io/:path*`, locale: false },
      ],
      afterFiles: [
        { source: "/api/:path*", destination: `${backendOrigin}/api/:path*` },
      ],
    };
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
