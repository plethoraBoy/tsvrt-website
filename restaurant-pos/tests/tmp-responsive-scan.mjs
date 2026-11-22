import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";

const BASE = "http://127.0.0.1:3000";
const routes = [
  ["login", "/en/login", false], ["dashboard", "/en", true], ["pos", "/en/pos", true],
  ["orders", "/en/orders", true], ["kitchen", "/en/kitchen", true], ["menu", "/en/menu", true],
  ["tables", "/en/tables", true], ["inventory", "/en/inventory", true],
  ["customers", "/en/customers", true], ["staff", "/en/staff", true],
  ["reports", "/en/reports", true], ["settings", "/en/settings", true], ["tamil", "/ta", false],
];
const browser = await chromium.launch({ channel: "chrome", headless: true });
const out = [];
for (const width of [390, 768, 1440]) {
  const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : width === 768 ? 900 : 1000 } });
  const page = await context.newPage();
  let loggedIn = false;
  for (const [name, route, needsAuth] of routes) {
    try {
      if (needsAuth && !loggedIn) {
        await page.goto(`${BASE}/en/login`, { waitUntil: "domcontentloaded" });
        await page.locator('input[name="identifier"]').fill("admin@pos.com");
        await page.locator('input[name="password"]').fill("password123");
        await page.getByRole("button", { name: "Sign in" }).click();
        await page.waitForURL(/\/(en)?\/?$/, { timeout: 30000, waitUntil: "domcontentloaded" });
        loggedIn = true;
      }
      await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(800);
      const info = await page.evaluate(() => {
        const w = window.innerWidth;
        const vis = (el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.display !== "none" && s.visibility !== "hidden" && r.width > 0 && r.height > 0; };
        const scrollableAncestor = (el) => {
          let n = el.parentElement;
          while (n) {
            const s = getComputedStyle(n);
            if (["auto", "scroll", "hidden"].includes(s.overflowX) && n.scrollWidth > n.clientWidth + 2) return `${n.tagName}.${(n.className || "").toString().slice(0, 50)}`;
            n = n.parentElement;
          }
          return null;
        };
        const offenders = [...document.querySelectorAll("body *")].filter((el) => {
          if (!vis(el)) return false;
          if (el.closest(".sidebar, .theme-builder-sheet, [aria-hidden='true']")) return false;
          const r = el.getBoundingClientRect();
          return r.right > w + 2 || r.left < -2;
        }).map((el) => {
          const r = el.getBoundingClientRect();
          return { tag: el.tagName, cls: (el.className || "").toString().slice(0, 90), left: Math.round(r.left), right: Math.round(r.right), scroller: scrollableAncestor(el), interactive: Boolean(el.closest("button,a,input,select,textarea,[role=button],[role=tab]")) };
        });
        const clippedInteractive = offenders.filter((o) => o.interactive && !o.scroller);
        const smallEls = [...document.querySelectorAll("button,a[href],input,select,[role=button]")].filter((el) => {
          if (!vis(el)) return false;
          const r = el.getBoundingClientRect();
          return r.width < 44 || r.height < 44;
        });
        const small = smallEls.length;
        const smallDetails = smallEls.slice(0, 12).map((el) => {
          const r = el.getBoundingClientRect();
          return {
            tag: el.tagName,
            cls: (el.className || "").toString().slice(0, 100),
            label: el.getAttribute("aria-label") || (el.textContent || "").trim().slice(0, 30),
            size: `${Math.round(r.width)}x${Math.round(r.height)}`,
          };
        });
        return {
          docOverflow: document.documentElement.scrollWidth - w,
          bodyOverflow: document.body.scrollWidth - w,
          offenderCount: offenders.length,
          clippedInteractiveCount: clippedInteractive.length,
          offenders: offenders.slice(0, 10),
          clippedInteractive: clippedInteractive.slice(0, 6),
          smallTargets: small,
          smallDetails,
          h1: document.querySelector("h1")?.textContent?.trim().slice(0, 50) || null,
        };
      });
      out.push({ width, name, route, ...info });
      console.log(`${width} ${name}: overflow=${info.docOverflow} offenders=${info.offenderCount} clipped=${info.clippedInteractiveCount} small=${info.smallTargets}`);
    } catch (e) {
      out.push({ width, name, route, error: String(e) });
      console.error(`FAIL ${width} ${name}: ${e}`);
    }
  }
  await context.close();
}
await browser.close();
await writeFile("docs/debug/responsive-scan.json", JSON.stringify(out, null, 2));
