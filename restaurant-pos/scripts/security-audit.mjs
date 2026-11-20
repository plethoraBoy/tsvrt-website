#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const level = process.env.AUDIT_LEVEL || "high";
const result = spawnSync("npx", ["--yes", "pnpm@10.15.0", "audit", `--audit-level=${level}`], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
