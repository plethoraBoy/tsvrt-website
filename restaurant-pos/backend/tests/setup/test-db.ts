import { execSync } from "child_process";
import { existsSync, mkdirSync, rmSync } from "fs";
import path from "path";

const backendRoot = path.resolve(__dirname, "../..");
const prismaDir = path.join(backendRoot, "prisma");
const testDb = path.join(prismaDir, "test.db");

if (!existsSync(prismaDir)) mkdirSync(prismaDir, { recursive: true });
rmSync(testDb, { force: true });

const env = { ...process.env, DATABASE_URL: "file:./test.db" };
const commandOptions = { cwd: backendRoot, env, stdio: "inherit" as const, shell: true };

execSync("yarn prisma migrate deploy", commandOptions);
execSync("yarn tsx prisma/seed.ts", commandOptions);

console.log("Test database ready: prisma/test.db");
