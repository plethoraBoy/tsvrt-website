import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome", headless: true });
for (const appearance of [null, "light", "dark"]) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:3000/en/login", { waitUntil: "domcontentloaded" });
  if (appearance) {
    await page.evaluate((a) => localStorage.setItem("pos_theme_builder_v1", JSON.stringify({ state: { config: { appearance: a } }, version: 0 })), appearance);
  }
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('input[name="identifier"]').fill("admin@pos.com");
  await page.locator('input[name="password"]').fill("password123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/(en)?\/?$/);
  await page.waitForTimeout(900);
  const before = await page.evaluate(() => ({ attr: document.documentElement.dataset.theme, stored: localStorage.getItem("theme"), builder: localStorage.getItem("pos_theme_builder_v1") }));
  await page.locator('button[aria-label^="Appearance"]').first().click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => ({ attr: document.documentElement.dataset.theme, stored: localStorage.getItem("theme"), colorScheme: document.documentElement.style.colorScheme, builder: localStorage.getItem("pos_theme_builder_v1") }));
  console.log(JSON.stringify({ appearance, before, after }, null, 2));
  await context.close();
}
await browser.close();
