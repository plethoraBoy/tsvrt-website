import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome", headless: true });
for (const width of [390, 768]) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const logs = [];
  page.on("console", (m) => logs.push(`${m.type()}: ${m.text().slice(0, 160)}`));
  await page.goto("http://127.0.0.1:3000/en/login", { waitUntil: "domcontentloaded" });
  await page.locator('input[name="identifier"]').waitFor();
  const buttons = await page.getByRole("button", { name: "Sign in" }).count();
  await page.evaluate(() => {
    window.__events = [];
    for (const type of ["pointerdown", "mousedown", "mouseup", "click", "submit"]) {
      document.addEventListener(type, (e) => window.__events.push(`${type}:${e.target?.tagName}:${e.target?.getAttribute("name") || e.target?.textContent?.trim().slice(0, 20)}`), true);
    }
  });
  const btn = page.getByRole("button", { name: "Sign in" });
  const box = await btn.boundingBox();
  const probe = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y);
    return { tag: el?.tagName, cls: el?.className?.toString().slice(0, 160), text: el?.textContent?.trim().slice(0, 40) };
  }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  await btn.click();
  await page.waitForTimeout(700);
  const out = await page.evaluate(() => ({
    events: window.__events,
    alerts: [...document.querySelectorAll('[role="alert"], [data-slot="form-message"]')].map((e) => e.textContent?.trim()),
    active: document.activeElement?.getAttribute("name") || document.activeElement?.tagName,
  }));
  console.log(JSON.stringify({ width, buttons, box, probe, ...out, warnings: logs.filter((l) => l.includes("hydrat")).slice(0, 2) }, null, 2));
  await context.close();
}
await browser.close();
