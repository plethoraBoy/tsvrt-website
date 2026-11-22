import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto("http://127.0.0.1:3000/en/login", { waitUntil: "domcontentloaded" });
await page.locator('input[name="identifier"]').fill("admin@pos.com");
await page.locator('input[name="password"]').fill("password123");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(/\/(en)?\/?$/, { timeout: 30000, waitUntil: "domcontentloaded" });
await page.goto("http://127.0.0.1:3000/en/pos", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1000);
await page.locator(".pos-tile:not([disabled])").first().click();
await page.getByRole("button", { name: /Add/ }).first().click();
await page.getByRole("button", { name: /Current order/ }).first().click();
await page.waitForTimeout(500);

const info = await page.evaluate(() => {
  const clearBefore = [...document.querySelectorAll("button")].find((el) => (el.textContent || "").includes("Clear cart"));
  clearBefore?.scrollIntoView({ block: "end", inline: "nearest" });
  const describe = (selector) => {
    const el = document.querySelector(selector);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return {
      top: Math.round(r.top), bottom: Math.round(r.bottom),
      left: Math.round(r.left), right: Math.round(r.right),
      height: Math.round(r.height),
      paddingBottom: s.paddingBottom, overflow: s.overflow, zIndex: s.zIndex,
    };
  };
  const clear = [...document.querySelectorAll("button")].find((el) => (el.textContent || "").includes("Clear cart"));
  const clearRect = clear?.getBoundingClientRect();
  return {
    main: describe(".app-shell main"),
    frame: describe("[data-pos-layout]"),
    nav: describe(".mobile-bottom-nav"),
    cart: describe('aside[aria-label="Current order"]'),
    cartParent: (() => {
      const el = document.querySelector('aside[aria-label="Current order"]')?.parentElement;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return { cls: String(el.className).slice(0, 100), top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), minHeight: s.minHeight, display: s.display };
    })(),
    clear: clearRect ? { top: Math.round(clearRect.top), bottom: Math.round(clearRect.bottom) } : null,
    clearScroller: (() => {
      let node = clearBefore?.parentElement;
      while (node) {
        const s = getComputedStyle(node);
        if (["auto", "scroll"].includes(s.overflowY)) {
          const r = node.getBoundingClientRect();
          return { tag: node.tagName, cls: String(node.className).slice(0, 90), top: Math.round(r.top), bottom: Math.round(r.bottom), scrollTop: node.scrollTop, scrollHeight: node.scrollHeight, clientHeight: node.clientHeight };
        }
        node = node.parentElement;
      }
      return null;
    })(),
    mainScroll: { scrollTop: document.querySelector(".app-shell main")?.scrollTop, scrollHeight: document.querySelector(".app-shell main")?.scrollHeight, clientHeight: document.querySelector(".app-shell main")?.clientHeight },
  };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
