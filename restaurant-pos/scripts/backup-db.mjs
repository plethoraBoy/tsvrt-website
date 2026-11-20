#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const envPaths = [join(root, ".env"), join(root, "backend", ".env")];
for (const envPath of envPaths) {
  if (!existsSync(envPath)) continue;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (!match || process.env[match[1]] !== undefined) continue;
    process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
}
const databaseUrl = process.env.DATABASE_URL || "";
const provider = (process.env.DATABASE_PROVIDER || "sqlite").toLowerCase();
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const backupDir = join(root, "backups");
mkdirSync(backupDir, { recursive: true });

if (provider === "sqlite") {
  const match = /^file:(.*)$/.exec(databaseUrl);
  if (!match) throw new Error("DATABASE_URL must look like file:./dev.db for SQLite backups.");
  const configured = match[1];
  const candidate = isAbsolute(configured)
    ? configured
    : resolve(root, "backend", "prisma", configured.replace(/^\.\//, ""));
  if (!existsSync(candidate)) throw new Error(`SQLite database not found at ${candidate}`);
  const output = join(backupDir, `sqlite-${stamp}.db`);
  copyFileSync(candidate, output);
  console.log(`SQLite backup written to ${output}`);
} else if (provider === "postgresql" || provider === "postgres") {
  if (!databaseUrl) throw new Error("DATABASE_URL is required for PostgreSQL backups.");
  const output = join(backupDir, `postgres-${stamp}.sql`);
  const result = spawnSync("pg_dump", [databaseUrl, "--no-owner", "--no-privileges", "--file", output], {
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
  console.log(`PostgreSQL backup written to ${output}`);
} else {
  throw new Error(`Unsupported DATABASE_PROVIDER: ${provider}`);
}

