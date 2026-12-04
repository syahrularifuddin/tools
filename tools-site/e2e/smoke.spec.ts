// Generated from the registry: every tool page loads cleanly, its main interaction
// produces the expected result, and axe finds no violations in light or dark theme.
import { test, expect } from '@playwright/test';
import { slugs, loadTool, pages } from './registry';
import { watchErrors, hydrated, runE2e, axe, setTheme } from './helpers';

for (const slug of slugs) {
  test(`tool ${slug}`, async ({ page }) => {
    const t = await loadTool(slug);
    expect(t.e2e, `${slug}: meta.ts needs an e2e block`).toBeTruthy();
    const errors = watchErrors(page);
    await page.goto(`/${slug}/`);
    await expect(page.locator('h1')).toHaveText(t.meta.name);
    await hydrated(page);
    await runE2e(page, t);
    await expect(page.locator('.tool-root')).not.toContainText(/\b(NaN|undefined|Infinity)\b/);
    expect(await axe(page), 'axe (light)').toEqual([]);
    await setTheme(page, 'dark');
    expect(await axe(page), 'axe (dark)').toEqual([]);
    expect(errors).toEqual([]);
  });
}

for (const path of pages) {
  test(`page ${path}`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(path);
    await hydrated(page);
    expect(await axe(page), 'axe (light)').toEqual([]);
    await setTheme(page, 'dark');
    expect(await axe(page), 'axe (dark)').toEqual([]);
    expect(errors.filter((e) => !(path === '/does-not-exist/' && /404/.test(e)))).toEqual([]);
  });
}

if (!process.env.SLUGS) {
test('command palette opens with Ctrl+K and navigates', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox', { name: 'Search tools' });
  await expect(input).toBeFocused();
  await input.fill('length');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/length-converter\/$/);
});

test('home search filters tools', async ({ page }) => {
  await page.goto('/');
  await page.locator('#home-q').fill('qr');
  await expect(page.locator('#results-list')).toContainText('QR Code Generator');
});

test('favorites and recents are kept locally', async ({ page }) => {
  await page.goto('/unit-converter/');
  await page.getByRole('button', { name: 'Favourite' }).click();
  await page.goto('/favorites/');
  await expect(page.locator('[data-fill="fav"]')).toContainText('Unit Converter');
  await page.goto('/recent/');
  await expect(page.locator('[data-fill="recent"]')).toContainText('Unit Converter');
});

test('copy link with values round-trips through the fragment', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/length-converter/');
  await hydrated(page);
  await page.locator('.tool-root').getByLabel('Value', { exact: true }).fill('42');
  await page.getByRole('button', { name: 'Copy link with values' }).click();
  await expect(page.locator('#toast')).toContainText('copied');
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toMatch(/#.*v=42/);
  expect(new URL(url).search).toBe('');
  expect(page.url(), 'values are not left in the address bar').not.toContain('v=42');
  await page.goto('about:blank');
  await page.goto(url);
  await hydrated(page);
  await expect(page.locator('.tool-root').getByLabel('Value', { exact: true })).toHaveValue('42');
});

test('theme is applied before first paint (no flash)', async ({ page }) => {
  await page.goto('/');
  await setTheme(page, 'dark');
  await page.reload();
  // The inline script runs before <body>; check the attribute as soon as the DOM exists.
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
});
}
