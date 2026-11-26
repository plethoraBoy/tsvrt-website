#!/usr/bin/env node
/**
 * Build the Electron desktop app against the deployed production API.
 *
 * The local apps/web/.env.local intentionally points at localhost for `yarn dev`.
 * Next.js gives process.env higher precedence than .env.local, so this wrapper
 * overrides only the server-origin variables while building the web bundle that
 * Electron packages. It does not modify any env file.
 *
 * It runs the vendored Yarn release with the current Node executable instead of
 * spawning `corepack.cmd`, which Node cannot spawn directly on Windows.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const yarnRelease = path.join(root, ".yarn", "releases", "yarn-4.18.1.cjs");
const productionApi = "https://skyview-all-api.onrender.com";

const env = {
  ...process.env,
  NODE_ENV: "production",
  BACKEND_ORIGIN: productionApi,
  CORE_API_ORIGIN: productionApi,
  CATALOG_API_ORIGIN: productionApi,
  ORDERS_API_ORIGIN: productionApi,
  ANALYTICS_API_ORIGIN: productionApi,
  NEXT_PUBLIC_API_BASE_URL: "/api",
  NEXT_PUBLIC_SOCKET_URL: "wss://skyview-all-api.onrender.com",
};

const steps = [
  [process.execPath, [yarnRelease, "workspace", "@restaurant-pos/web", "build"]],
  [process.execPath, [yarnRelease, "workspace", "@restaurant-pos/desktop", "build:win"]],
];

for (const [executable, args] of steps) {
  const result = spawnSync(executable, args, {
    cwd: root,
    env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log(`[desktop] production API build complete: ${productionApi}`);
