import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const width = Number(process.env.UI_WIDTH || 1440);
const outDir = "docs/debug";
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width, height: 900 }, locale: "en-US" });
const page = await context.newPage();
const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("pageerror", (e) => pageErrors.push(e.message));
page.on("requestfailed", (r) => failedRequests.push(`${r.method()} ${r.url()} ${r.failure()?.errorText || ""}`));

const log = { width, steps: [] };
const geom = (el) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const s = getComputedStyle(el);
  return {
    x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
    display: s.display, visibility: s.visibility, opacity: s.opacity,
    color: s.color, background: s.backgroundColor,
    fontSize: s.fontSize, lineHeight: s.lineHeight, textAlign: s.textAlign,
  };
};
const snap = async (name) => {
  const info = await page.evaluate(() => {
    const offenders = [...document.querySelectorAll("body *")]
      .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 2)
      .slice(0, 12)
      .map((el) => `${el.tagName}.${(el.className || "").toString().slice(0, 100)} right=${Math.round(el.getBoundingClientRect().right)}`);
    return {
      docWidth: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
      offenders,
      theme: document.documentElement.getAttribute("data-theme"),
      storedTheme: localStorage.getItem("theme"),
      builder: (() => { try { return JSON.parse(localStorage.getItem("pos_theme_builder_v1") || "null")?.state?.config?.appearance ?? null; } catch { return null; } })(),
    };
  });
  log.steps.push({ name, url: page.url(), title: await page.title(), ...info });
};

await page.goto("http://127.0.0.1:3000/en/login", { waitUntil: "domcontentloaded" });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: "domcontentloaded" });
await page.locator('input[name="identifier"]').waitFor();
await snap("login-initial");

const beforeErrors = await page.locator('[role="alert"], .field-error, [data-slot="form-message"], p.text-danger, p.text-destructive, p.text-red-500').count();
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForTimeout(500);
const validation = await page.evaluate(() => ({
  alerts: [...document.querySelectorAll('[role="alert"], [data-slot="form-message"]')].map((el) => ({ text: el.textContent?.trim(), rect: (() => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })() })),
  identifier: document.querySelector('input[name="identifier"]')?.getAttribute("aria-invalid"),
  password: document.querySelector('input[name="password"]')?.getAttribute("aria-invalid"),
  focused: document.activeElement?.getAttribute("name") || document.activeElement?.tagName,
}));
log.loginValidation = { beforeErrors, ...validation };
log.loginGeometry = await page.evaluate(() => {
  const rect = (s) => { const e = document.querySelector(s); const r = e?.getBoundingClientRect(); return r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null; };
  return {
    card: rect("form"),
    identifier: rect('input[name="identifier"]'),
    password: rect('input[name="password"]'),
    submit: rect('button[type="submit"]'),
    forgot: [...document.querySelectorAll("button")].find((b) => b.textContent?.includes("Forgot"))?.getBoundingClientRect().toJSON(),
  };
});

await page.locator('input[name="identifier"]').fill("admin@pos.com");
await page.locator('input[name="password"]').fill("password123");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(/\/(en)?\/?$/, { timeout: 30000 });
await page.waitForTimeout(1200);
await snap("dashboard");

const themeInfo = await page.evaluate(() => [...document.querySelectorAll("button")].filter((b) => (b.getAttribute("aria-label") || "").toLowerCase().includes("appearance")).map((b) => {
  const r = b.getBoundingClientRect(); const s = getComputedStyle(b);
  return { label: b.getAttribute("aria-label"), visible: r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none", display: s.display, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), cls: b.className.slice(0, 140) };
}));
log.themeButtons = themeInfo;
const visibleTheme = themeInfo.findIndex((b) => b.visible);
if (visibleTheme >= 0) {
  await page.locator('button[aria-label*="Appearance"]').nth(visibleTheme).click();
  const options = await page.locator('[role="menuitem"], [role="option"]').allTextContents();
  log.themeMenu = options;
  const dark = page.getByRole("menuitem", { name: /Dark/i }).or(page.getByRole("option", { name: /Dark/i }));
  if (await dark.count()) {
    await dark.first().click();
    await page.waitForTimeout(500);
    log.themeAfterClick = await page.evaluate(() => ({ attr: document.documentElement.getAttribute("data-theme"), stored: localStorage.getItem("theme"), colorScheme: document.documentElement.style.colorScheme }));
  }
}

if (width < 768) {
  const open = page.getByRole("button", { name: /Open navigation|navigation/i }).first();
  if (await open.count()) await open.click();
}
const posLinks = page.getByRole("link", { name: /POS Terminal/i });
log.posLinkCount = await posLinks.count();
if (await posLinks.count()) {
  await posLinks.first().click();
  await page.waitForTimeout(2000);
  await snap("pos-click");
  log.posAfterClick = await page.evaluate(() => ({ body: document.body.innerText.slice(0, 240), posFrame: document.querySelector("[data-pos-layout]")?.getAttribute("data-pos-layout") || null }));
}

await page.goto("http://127.0.0.1:3000/en/orders", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1800);
await snap("orders");
log.ordersGeometry = await page.evaluate(() => {
  const byText = (text) => [...document.querySelectorAll("button,[role='tab']")].find((e) => e.textContent?.trim().toLowerCase().includes(text.toLowerCase()));
  const tabs = [...document.querySelectorAll("[role='tablist']")].map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), scrollW: e.scrollWidth, clientW: e.clientWidth }; });
  const cards = [...document.querySelectorAll(".card")].slice(0, 8).map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), text: e.textContent?.trim().slice(0, 50) }; });
  const pay = byText("Pay"); const pr = pay?.getBoundingClientRect();
  return { tabs, cards, pay: pr ? { x: Math.round(pr.x), y: Math.round(pr.y), w: Math.round(pr.width), h: Math.round(pr.height) } : null, bodyText: document.body.innerText.slice(0, 600) };
});

log.consoleErrors = consoleErrors.slice(0, 20);
log.pageErrors = pageErrors.slice(0, 20);
log.failedRequests = failedRequests.slice(0, 20);
await writeFile(`${outDir}/ui-diagnose-${width}.json`, JSON.stringify(log, null, 2));
console.log(JSON.stringify({ width, loginValidation: log.loginValidation, loginGeometry: log.loginGeometry, themeButtons: log.themeButtons, themeMenu: log.themeMenu, themeAfterClick: log.themeAfterClick, posLinkCount: log.posLinkCount, posAfterClick: log.posAfterClick, steps: log.steps, ordersGeometry: log.ordersGeometry, consoleErrors, pageErrors, failedRequests }, null, 2));
await browser.close();
