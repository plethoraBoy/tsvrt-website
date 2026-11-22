import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const BASE = "http://127.0.0.1:3000";
const OUT = "docs/debug/screens";
const routes = [
  ["login", "/en/login", false], ["dashboard", "/en", true], ["pos", "/en/pos", true],
  ["orders", "/en/orders", true], ["kitchen", "/en/kitchen", true], ["menu", "/en/menu", true],
  ["tables", "/en/tables", true], ["inventory", "/en/inventory", true],
  ["customers", "/en/customers", true], ["staff", "/en/staff", true],
  ["reports", "/en/reports", true], ["settings", "/en/settings", true], ["tamil", "/ta", false],
];
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
for (const width of [390, 768]) {
  const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
  const page = await context.newPage();
  let loggedIn = false;
  for (const [name, route, needsAuth] of routes) {
    if (needsAuth && !loggedIn) {
      await page.goto(`${BASE}/en/login`, { waitUntil: "domcontentloaded" });
      await page.locator('input[name="identifier"]').fill("admin@pos.com");
      await page.locator('input[name="password"]').fill("password123");
      await page.getByRole("button", { name: "Sign in" }).click();
      await page.waitForURL(/\/(en)?\/?$/, { timeout: 30000 });
      loggedIn = true;
    }
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${OUT}/${name}-${width}.png` });
  }
  await context.close();
}
await browser.close();
