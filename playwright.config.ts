import { defineConfig } from '@playwright/test';

// Runs against the production build (`astro preview`), because the CSP only exists there.
const PORT = 4329;
const external = process.env.BASE_URL; // set by scripts/agent-check.mjs
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: process.env.SLUGS ? 3 : process.env.CI ? 2 : 6,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 30_000,
  use: {
    baseURL: external ?? `http://localhost:${PORT}`,
    channel: 'chrome', // the installed Google Chrome; no browser download needed
    locale: 'en-US',
    timezoneId: 'Asia/Jakarta',
    serviceWorkers: 'block',
    actionTimeout: 20_000, // a click on a missing button fails fast instead of eating the whole test budget
  },
  webServer: external ? undefined : {
    command: `node scripts/serve.mjs dist ${PORT}`, // not astro preview: in Astro 7 that is a single background daemon
    port: PORT,
    reuseExistingServer: !process.env.CI,
    env: { ASTRO_TELEMETRY_DISABLED: '1' },
  },
});
