// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import toolRoutes from './scripts/tool-routes.mjs';
import site from './site.config.mjs';
import fs from 'node:fs';
import crypto from 'node:crypto';

// The pre-paint theme script is inline; Astro hashes only the scripts it bundles, so hash this one here.
const themeJs = fs.readFileSync(new URL('./src/lib/theme-inline.js', import.meta.url), 'utf8');
/** @param {string} t @returns {`sha256-${string}`} */
const sha = (t) => `sha256-${crypto.createHash('sha256').update(t).digest('base64')}`;
const themeHash = sha(themeJs);
// Native prefetch on hover (Speculation Rules): no JS shipped for it.
const speculation = fs.readFileSync(new URL('./src/lib/speculation.json', import.meta.url), 'utf8').trim();

/** @param {string} id */
function isCore(id) {
  if (/node_modules\/(\.pnpm\/svelte@[^/]+\/node_modules\/)?svelte\//.test(id)) return !id.includes('/server/');
  if (id.includes('@astrojs/svelte-renderer/dist/client')) return true;
  return /\/src\/lib\/(num|tool-state\.svelte|money|clipboard|url)\.ts$/.test(id)
    || /\/src\/components\/(Field|NumberInput|ResultCard|CopyButton|TextField|Select|Segmented)\.svelte/.test(id);
}

/** @type {import('astro').ViteUserConfig['plugins']} */
const sizePlugins = [{
  // Island icons (lib/icons.ts): strip the licence comment and size to 1em at build time, so each
  // icon module is a plain string and nothing runs in the browser.
  name: 'lucide-icons',
  enforce: 'pre',
  load(id) {
    const file = id.match(/^(.*[\\/]lucide-static[\\/]icons[\\/][\w-]+\.svg)\?raw$/)?.[1];
    if (!file) return;
    const svg = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/\s*\n\s*/g, ' ').replace(/\s*(\/?>)\s*/g, '$1').trim()
      .replace(/^<svg[^>]*>/, (o) => o.replace(/\s(width|height|class|xmlns)="[^"]*"/g, '')
        .replace('<svg', '<svg width="1em" height="1em" aria-hidden="true" focusable="false"'));
    return `export default ${JSON.stringify(svg)};`;
  },
}, {
  // Vite wraps every import() in a 1.8 KB helper that preloads the target's JS and CSS. This smaller
  // one only loads CSS deps; the JS it would preload (core, nav) is already on the page.
  name: 'lean-preload',
  enforce: 'pre',
  // And no JS preload lists for import().
  configEnvironment: () => ({ build: { modulePreload: { resolveDependencies: () => [] } } }),
  load(id) {
    if (id !== '\0vite/preload-helper.js') return;
    return `export const __vitePreload = (load, deps) => Promise.all((deps || [])
  .filter((d) => d.endsWith('.css') && !document.querySelector('link[href="/' + d + '"]'))
  .map((d) => new Promise((ok, fail) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/' + d; l.onload = ok; l.onerror = fail; document.head.append(l); })))
  .then(() => load());`;
  },
}];

export default defineConfig({
  site: `https://${site.domain}`,
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory', inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  markdown: { syntaxHighlight: false },
  integrations: [toolRoutes(), svelte()],
  vite: {
    plugins: [tailwindcss(), ...sizePlugins],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              // What the shell script needs on every page besides its own code: localStorage helpers
              // and the import() helper. Kept out of core so pages without an island skip the runtime.
              { name: 'shell', test: (id) => /[\\/]src[\\/]lib[\\/]storage\.ts$/.test(id) || id === '\0vite/preload-helper.js', priority: 2 },
              // One cacheable "core" chunk for what nearly every tool page loads (Svelte runtime,
              // shared form components and helpers) instead of ~15 tiny chunks gzipped one by one.
              { name: 'core', test: isCore, priority: 1 },
            ],
          },
        },
      },
    },
  },
  security: {
    csp: {
      algorithm: 'SHA-256',
      directives: [
        "default-src 'self'",
        "connect-src 'self'",
        "img-src 'self' data: blob:",
        "media-src 'self' blob:",
        "font-src 'self'",
        "worker-src 'self'",
        "manifest-src 'self'",
        "frame-src 'none'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
      ],
      scriptDirective: { hashes: [themeHash, sha(speculation)], resources: ["'self'"] },
      // style="" attributes (Svelte style: directives, charts) need 'unsafe-inline' in style-src-attr.
      // <style> elements stay hash-only. Remote fonts/images stay blocked by font-src/img-src.
      styleDirective: { resources: ["'self'", { resource: "'unsafe-inline'", kind: 'attribute' }] },
    },
  },
});
