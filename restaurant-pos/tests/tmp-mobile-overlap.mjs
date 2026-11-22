import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";

const BASE = "http://127.0.0.1:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
const results = [];

const rects = () => page.evaluate(() => {
  const rect = (selector) => {
    const el = document.querySelector(selector);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return {
      top: Math.round(r.top), bottom: Math.round(r.bottom),
      left: Math.round(r.left), right: Math.round(r.right),
      width: Math.round(r.width), height: Math.round(r.height),
      z: s.zIndex, display: s.display, visibility: s.visibility, bottomStyle: s.bottom,
    };
  };
  return {
    nav: rect(".mobile-bottom-nav"),
    toast: rect(".ui-toast-viewport"),
    floating: rect(".theme-builder-floating"),
    sheet: rect(".theme-builder-sheet"),
    dialog: rect("[role='dialog']"),
  };
});

await page.goto(`${BASE}/en/login`, { waitUntil: "domcontentloaded" });
await page.locator('input[name="identifier"]').fill("admin@pos.com");
await page.locator('input[name="password"]').fill("password123");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(/\/(en)?\/?$/, { timeout: 30000, waitUntil: "domcontentloaded" });

for (const route of ["/en", "/en/pos", "/en/orders", "/en/reports"]) {
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(700);
  const info = await page.evaluate(() => {
    const nav = document.querySelector(".mobile-bottom-nav");
    const navRect = nav.getBoundingClientRect();
    const main = document.querySelector(".app-shell main");
    if (main) main.scrollTop = main.scrollHeight;
    // Return the portion of the element that is actually painted after
    // clipping by scrollable/hidden ancestors.
    const visibleRect = (el) => {
      const s = getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return null;
      let r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return null;
      let node = el.parentElement;
      while (node) {
        const ns = getComputedStyle(node);
        if (["auto", "scroll", "hidden", "clip"].includes(ns.overflowX) || ["auto", "scroll", "hidden", "clip"].includes(ns.overflowY)) {
          const nr = node.getBoundingClientRect();
          const left = Math.max(r.left, nr.left);
          const right = Math.min(r.right, nr.right);
          const top = Math.max(r.top, nr.top);
          const bottom = Math.min(r.bottom, nr.bottom);
          if (right <= left || bottom <= top) return null;
          r = { left, right, top, bottom, width: right - left, height: bottom - top };
        }
        node = node.parentElement;
      }
      if (r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) return null;
      return r;
    };
    const overlaps = [...document.querySelectorAll("button,a[href],input,select,textarea")]
      .filter((el) => !el.closest(".mobile-bottom-nav, .sidebar, [aria-hidden='true']"))
      .map((el) => ({ el, r: visibleRect(el) }))
      .filter(({ r }) => r)
      .filter(({ r }) => r.bottom > navRect.top + 1 && r.top < navRect.bottom - 1)
      .map(({ el, r }) => ({
        label: el.getAttribute("aria-label") || (el.textContent || "").trim().slice(0, 30),
        cls: String(el.className).slice(0, 90),
        bottom: Math.round(r.bottom),
        scroller: (() => {
          let node = el.parentElement;
          while (node) {
            const s = getComputedStyle(node);
            if (["auto", "scroll", "hidden"].includes(s.overflowY) && node.scrollHeight > node.clientHeight + 2) {
              return `${node.tagName}.${String(node.className).slice(0, 50)}`;
            }
            node = node.parentElement;
          }
          return null;
        })(),
      }));
    return { route: location.pathname, navTop: Math.round(navRect.top), overlaps };
  });
  results.push({ check: `content-clear-of-nav ${route}`, ...info });
}

// Trigger a real POS toast by adding an item and clearing the cart.
await page.goto(`${BASE}/en/pos`, { waitUntil: "domcontentloaded" });
await page.locator(".pos-tile:not([disabled])").first().click({ timeout: 15000 });
await page.getByRole("button", { name: /Add/ }).first().click();
await page.getByRole("button", { name: /Current order/ }).first().click();
await page.getByRole("button", { name: /Clear/ }).first().click();
await page.locator(".ui-toast-viewport").waitFor({ state: "visible", timeout: 10000 });
// Exercise the bottom-anchored preference, which is the only toast placement
// that can conflict with the mobile navigation.
await page.evaluate(() => { document.documentElement.dataset.toastPosition = "bottom-right"; });
await page.waitForTimeout(100);
let r = await rects();
results.push({
  check: "toast-clear-of-nav",
  navTop: r.nav?.top,
  toastBottom: r.toast?.bottom,
  toastBottomStyle: r.toast?.bottomStyle,
  pass: Boolean(r.nav && r.toast && r.toast.bottom <= r.nav.top + 1),
});

// Theme-builder floating control must stay above the nav.
r = await rects();
results.push({
  check: "theme-floating-clear-of-nav",
  navTop: r.nav?.top,
  floatingBottom: r.floating?.bottom,
  pass: Boolean(r.nav && r.floating && r.floating.bottom <= r.nav.top + 1),
});

// Dialogs and the theme-builder drawer must stack above the nav.
await page.getByRole("button", { name: "Search" }).first().click();
await page.locator("[role='dialog']").waitFor({ state: "visible", timeout: 10000 });
r = await rects();
results.push({
  check: "dialog-above-nav",
  dialogZ: Number(r.dialog?.z),
  navZ: Number(r.nav?.z),
  pass: Number(r.dialog?.z) > Number(r.nav?.z),
});
await page.keyboard.press("Escape");

await page.locator(".theme-builder-floating").click();
await page.locator(".theme-builder-sheet").waitFor({ state: "visible", timeout: 10000 });
r = await rects();
results.push({
  check: "drawer-above-nav",
  sheetZ: Number(r.sheet?.z),
  navZ: Number(r.nav?.z),
  pass: Number(r.sheet?.z) > Number(r.nav?.z),
});

for (const result of results) {
  const state = result.pass === false || result.overlaps?.length ? "FAIL" : "PASS";
  console.log(`${state} ${result.check}${result.overlaps?.length ? ` overlaps=${JSON.stringify(result.overlaps)}` : ""}${result.toastBottomStyle ? ` toast=${JSON.stringify({ navTop: result.navTop, toastBottom: result.toastBottom, bottomStyle: result.toastBottomStyle })}` : ""}`);
}
await writeFile("docs/debug/mobile-overlap.json", JSON.stringify(results, null, 2));
await context.close();
await browser.close();
