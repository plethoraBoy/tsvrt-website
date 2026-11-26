#!/usr/bin/env node
/**
 * Build the Electron desktop app against the desktop-managed local backend.
 *
 * Phones reach `http://<lan-ip>:3000/api`; the bundled Next standalone server
 * rewrites `/api` to this origin, where the desktop app runs the local gateway.
 * Localhost remains the default even for a production build — Next gives
 * process.env higher precedence than .env.local, so these overrides are
 * injected for the build only and no env file is modified.
 *
 * Fallback: set DESKTOP_BACKEND_ORIGIN to the deployed Render API to build
 * against the remote service instead. At runtime set POS_SKIP_MANAGED_BACKEND=1
 * if you do not want the desktop to spawn a local gateway in that mode.
 *
 * It runs the vendored Yarn release with the current Node executable instead
 * of spawning `corepack.cmd`, which Node cannot spawn directly on Windows.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const yarnRelease = path.join(root, ".yarn", "releases", "yarn-4.18.1.cjs");
const localBackendOrigin = "http://127.0.0.1:4000";
const backendOrigin = process.env.DESKTOP_BACKEND_ORIGIN?.trim() || localBackendOrigin;

const env = {
  ...process.env,
  NODE_ENV: "production",
  BACKEND_ORIGIN: backendOrigin,
  CORE_API_ORIGIN: backendOrigin,
  CATALOG_API_ORIGIN: backendOrigin,
  ORDERS_API_ORIGIN: backendOrigin,
  ANALYTICS_API_ORIGIN: backendOrigin,
  NEXT_PUBLIC_API_BASE_URL: "/api",
  NEXT_PUBLIC_SOCKET_URL: backendOrigin,
};

const steps = [
  // Must run before packaging: the runtime bundler stages compiled code plus
  // production node_modules, which electron-builder copies as backend-dist.
  [process.execPath, [yarnRelease, "workspace", "@restaurant-pos/backend", "build"]],
  [process.execPath, [path.join(root, "scripts", "bundle-backend-runtime.mjs")]],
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

console.log(`[desktop] local backend desktop build complete: ${backendOrigin}`);
