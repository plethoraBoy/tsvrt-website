import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await page.goto("http://127.0.0.1:3000/en/login", { waitUntil: "domcontentloaded" });
await page.locator('input[name="identifier"]').fill("admin@pos.com");
await page.locator('input[name="password"]').fill("password123");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(/\/(en)?\/?$/);
await page.waitForTimeout(1000);
const trigger = page.locator('button[aria-label^="Appearance"]').first();
await trigger.click();
await page.waitForTimeout(300);
const info = await page.evaluate(() => ({
  roles: [...document.querySelectorAll("[role]")].map((e) => ({ role: e.getAttribute("role"), text: e.textContent?.trim().slice(0, 60), visible: !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length) })).filter((x) => x.visible).slice(-30),
  bodyTail: document.body.innerText.slice(-500),
  html: [...document.querySelectorAll("[data-radix-popper-content-wrapper], [role='menu'], [role='listbox']")].map((e) => e.outerHTML.slice(0, 1200)),
}));
console.log(JSON.stringify(info, null, 2));
await browser.close();
