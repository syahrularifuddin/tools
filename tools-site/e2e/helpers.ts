import { expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';
import type { TestTool } from './registry';

const fixtures = path.resolve(import.meta.dirname, 'fixtures');

/** Collect console errors and page errors. CSP violations show up here too. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** Wait until every Astro island has hydrated. */
export async function hydrated(page: Page): Promise<void> {
  await page.waitForFunction(() => [...document.querySelectorAll('astro-island')].every((el) => !el.hasAttribute('ssr')), null, { timeout: 10_000 });
}

/** Fill inputs by their visible label, as the tool's meta.ts e2e block describes. */
export async function runE2e(page: Page, t: TestTool): Promise<void> {
  if (!t.e2e) return;
  const root = page.locator('.tool-root');
  for (const [label, names] of Object.entries(t.e2e.upload ?? {})) {
    const files = [names].flat().map((n) => path.join(fixtures, n));
    await root.getByLabel(label, { exact: true }).and(root.locator('input[type=file]')).first().setInputFiles(files);
  }
  for (const [label, value] of Object.entries(t.e2e.fill ?? {})) {
    // Form controls only: a tab panel can share its tab's name ("Link").
    const field = root.getByLabel(label, { exact: true }).and(root.locator('input, textarea, select')).first();
    const tag = await field.evaluate((el) => el.tagName);
    if (tag === 'SELECT') await field.selectOption(value);
    else await field.fill(value);
  }
  for (const name of t.e2e.click ?? []) await root.getByRole('button', { name, exact: true }).first().click();
  // File work (decoding images, rendering PDFs) can take a few seconds in CI.
  const timeout = t.e2e.upload || t.e2e.click ? 20_000 : 5_000;
  for (const text of [t.e2e.expect].flat()) await expect(root).toContainText(text, { timeout });
  await page.waitForTimeout(250); // let colour transitions settle before axe measures contrast
}

export async function axe(page: Page): Promise<string[]> {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  return r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')})`);
}

export async function setTheme(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.evaluate((t) => {
    localStorage.setItem('ht:settings', JSON.stringify({ theme: t }));
    document.documentElement.dataset.theme = t;
  }, theme);
  await page.waitForTimeout(350); // let colour transitions finish before measuring contrast
}
