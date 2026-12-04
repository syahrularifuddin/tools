// The privacy contract, checked on the production build for every tool:
//  1. every request from navigation start is a same-origin GET for a static file;
//  2. typing a canary into every input and using the tool makes no new request
//     (lazy JS chunks of our own are the only exception) and the canary appears in
//     no URL, request body, page URL or title, and is not written to storage (Web Storage, cookies,
//     IndexedDB names, CacheStorage keys); no WebSocket is ever opened;
//  3. after a first visit, everything still works offline.
import { test, expect, type Request, type Page, type BrowserContext } from '@playwright/test';
import { slugs, loadTool, pages } from './registry';
import path from 'node:path';
import { hydrated, runE2e } from './helpers';

const fixtures = path.resolve(import.meta.dirname, 'fixtures');

const CANARY = 'canary7Zq9xK';
const STATIC = /\/$|\.(html|js|mjs|css|svg|png|webmanifest|json|woff2|txt|ico)$/;

// On the context, not the page: that also sees service-worker and popup requests.
function record(context: BrowserContext, page: Page) {
  const reqs: Request[] = [];
  context.on('request', (r) => reqs.push(r));
  page.on('websocket', (ws) => expect.soft(ws.url(), 'WebSocket opened').toBe(''));
  return reqs;
}

function check(reqs: Request[], origin: string) {
  for (const r of reqs) {
    const u = new URL(r.url());
    if (u.protocol === 'data:' || u.protocol === 'blob:') continue;
    expect(u.origin, `request to another origin: ${r.url()}`).toBe(origin);
    expect(r.method(), `non-GET request: ${r.url()}`).toBe('GET');
    expect(u.pathname, `not a static file: ${r.url()}`).toMatch(STATIC);
    expect(u.search, `query string sent: ${r.url()}`).toBe('');
    expect(r.url()).not.toContain(CANARY);
    expect(r.postData() ?? '').not.toContain(CANARY);
  }
}

async function useEveryInput(page: Page, upload: Record<string, string | string[]> = {}) {
  const root = page.locator('.tool-root');
  // File tools: open the e2e fixture first, so the processing code runs too.
  for (const [label, names] of Object.entries(upload)) {
    await root.getByLabel(label, { exact: true }).and(root.locator('input[type=file]')).first()
      .setInputFiles([names].flat().map((n) => path.join(fixtures, n)));
  }
  await page.waitForTimeout(upload && Object.keys(upload).length ? 1_500 : 0);
  const fields = root.locator('input:not([type=file]):not([type=checkbox]):not([type=radio]):not([type=color]):not([type=range]):not([type=date]):not([type=time]):not([type=datetime-local]):not([type=hidden]), textarea');
  const n = await fields.count();
  for (let i = 0; i < n; i++) {
    const f = fields.nth(i);
    if (!(await f.isVisible()) || !(await f.isEditable())) continue;
    await f.fill(`${CANARY} 12345.678`);
    await f.press('Tab');
  }
  // Click the tool's own buttons (not camera or downloads: those open OS-level UI).
  const buttons = root.locator('button:visible');
  const m = Math.min(await buttons.count(), 25);
  for (let i = 0; i < m; i++) {
    const b = buttons.nth(i);
    // A click may remove later buttons (e.g. "remove row"), so every probe has a short timeout.
    if (!(await b.count())) break;
    const label = ((await b.getAttribute('aria-label', { timeout: 1_000 }).catch(() => '')) ?? '') + (await b.innerText({ timeout: 1_000 }).catch(() => ''));
    if (/camera|webcam|record|screen|microphone|png|svg|csv|zip|pdf|download|export|save/i.test(label) || !(await b.isEnabled({ timeout: 1_000 }).catch(() => false))) continue;
    await b.click({ timeout: 2_000 }).catch(() => {});
  }
  await page.getByRole('button', { name: 'Copy link with values' }).click().catch(() => {});
}

for (const slug of slugs) {
  test(`privacy: ${slug}`, async ({ page, baseURL, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const reqs = record(context, page);
    const navs: string[] = [];
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) navs.push(f.url()); });
    await page.goto(`/${slug}/`, { waitUntil: 'networkidle' });
    await hydrated(page);
    const origin = new URL(baseURL!).origin;
    check(reqs, origin);
    const before = reqs.length;

    const { e2e } = await loadTool(slug);
    await useEveryInput(page, e2e?.upload);
    await page.waitForTimeout(300);
    const after = reqs.slice(before);
    for (const r of after) {
      const u = new URL(r.url());
      // In-memory previews of uploaded fixtures, and same-origin speculation-rules prefetch of a
      // related tool page the pointer happened to rest on: neither carries input. check() still
      // vets both (origin, method, static path, canary).
      if (u.protocol === 'blob:' || u.protocol === 'data:') continue;
      // Prefetch headers vary by Chrome version, so match the shape instead: a bare tool page path.
      if (/^\/[a-z0-9-]+\/$/.test(u.pathname)) continue;
      expect(u.pathname, `new request after typing: ${r.url()}`).toMatch(/^\/(_astro\/[\w.-]+\.m?js|favicon\.svg|manifest\.webmanifest|icons\/[\w.-]+\.png)$/);
    }
    check(reqs, origin);

    for (const u of navs) expect(new URL(u).origin, `page navigated away to ${u}`).toBe(origin);
    expect(page.url(), 'canary in the page URL').not.toContain(CANARY);
    expect(await page.title(), 'canary in the page title').not.toContain(CANARY);
    const stored = await page.evaluate(async () => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie
      + JSON.stringify((await indexedDB.databases()).map((d) => d.name)) + JSON.stringify('caches' in self ? await caches.keys() : []));
    expect(stored, 'inputs must not be persisted by default').not.toContain(CANARY);
    expect(await page.evaluate(() => document.cookie)).toBe('');
  });
}

for (const path of pages) {
  test(`privacy: page ${path}`, async ({ page, baseURL, context }) => {
    const reqs = record(context, page);
    await page.goto(path, { waitUntil: 'networkidle' });
    check(reqs, new URL(baseURL!).origin);
  });
}

if (!process.env.SLUGS) test.describe('offline after first visit', () => {
  test.use({ serviceWorkers: 'allow' });
  test('every tool works offline', async ({ page, context }) => {
    test.setTimeout(900_000); // one browser visits every tool page in turn (543 and counting)
    await page.goto('/');
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
      return reg.active?.state;
    });
    await context.setOffline(true);
    for (const slug of slugs) {
      const t = await loadTool(slug);
      await page.goto(`/${slug}/`);
      await expect(page.locator('h1'), slug).toHaveText(t.meta.name);
      await hydrated(page);
      await runE2e(page, t);
    }
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await context.setOffline(false);
  });
});
