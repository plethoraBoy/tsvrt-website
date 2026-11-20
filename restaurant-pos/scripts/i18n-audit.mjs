#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const localeDir = resolve(root, "packages", "shared", "src", "locales");
const en = JSON.parse(readFileSync(resolve(localeDir, "en.json"), "utf8"));
const ta = JSON.parse(readFileSync(resolve(localeDir, "ta.json"), "utf8"));

function flatten(value, prefix = "", out = new Map()) {
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === "object" && !Array.isArray(child)) flatten(child, path, out);
    else out.set(path, child);
  }
  return out;
}

const enKeys = flatten(en);
const taKeys = flatten(ta);
const missingInTa = [...enKeys.keys()].filter((key) => !taKeys.has(key));
const missingInEn = [...taKeys.keys()].filter((key) => !enKeys.has(key));
const emptyValues = [...enKeys.entries()]
  .filter(([, value]) => typeof value !== "string" || value.trim() === "")
  .map(([key]) => key);

if (missingInTa.length || missingInEn.length || emptyValues.length) {
  console.error("i18n catalogs are out of sync");
  if (missingInTa.length) console.error(`Missing in ta.json:\n  ${missingInTa.join("\n  ")}`);
  if (missingInEn.length) console.error(`Missing in en.json:\n  ${missingInEn.join("\n  ")}`);
  if (emptyValues.length) console.error(`Empty values in en.json:\n  ${emptyValues.join("\n  ")}`);
  process.exit(1);
}

console.log(`i18n catalogs match (${enKeys.size} keys).`);
