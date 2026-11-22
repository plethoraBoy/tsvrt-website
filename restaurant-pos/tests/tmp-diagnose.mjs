import { chromium } from '@playwright/test';

const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
p.on('response', (r) => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url()); });

await p.goto('http://127.0.0.1:3000/en/login', { waitUntil: 'domcontentloaded' });
await p.locator('input[name="identifier"]').fill('admin@pos.com');
await p.locator('input[name="password"]').fill('password123');
await p.getByRole('button', { name: 'Sign in' }).click();
await p.waitForTimeout(4000);
console.log('URL_AFTER', p.url());
console.log('TEXT', (await p.locator('body').innerText()).slice(0, 1000));
await b.close();
