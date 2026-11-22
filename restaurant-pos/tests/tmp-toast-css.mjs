import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto("http://127.0.0.1:3000/en/login", { waitUntil: "domcontentloaded" });
await page.locator('input[name="identifier"]').fill("admin@pos.com");
await page.locator('input[name="password"]').fill("password123");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(/\/(en)?\/?$/, { timeout: 30000, waitUntil: "domcontentloaded" });
await page.goto("http://127.0.0.1:3000/en/pos", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
await page.locator(".pos-tile:not([disabled])").first().click();
await page.getByRole("button", { name: /Add/ }).first().click();
await page.getByRole("button", { name: /Current order/ }).first().click();
await page.getByRole("button", { name: /Clear cart/ }).first().click();
await page.locator(".ui-toast-viewport").waitFor({ state: "visible", timeout: 10000 });

const info = await page.evaluate(() => {
  const el = document.querySelector(".ui-toast-viewport");
  const rules = [];
  const collect = (list, media = "") => {
    for (const rule of list) {
      if (rule.cssRules) collect(rule.cssRules, media || (rule.conditionText ?? ""));
      if (rule.selectorText?.includes("ui-toast-viewport")) {
        rules.push({ media: media || null, selector: rule.selectorText, css: rule.style.cssText });
      }
    }
  };
  for (const sheet of document.styleSheets) {
    try { collect(sheet.cssRules); } catch { /* ignore cross-origin */ }
  }
  return {
    htmlAttr: document.documentElement.getAttribute("data-toast-position"),
    computedBottom: getComputedStyle(el).bottom,
    classes: el.className,
    rules,
  };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
