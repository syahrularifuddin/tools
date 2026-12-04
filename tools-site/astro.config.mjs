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

export default defineConfig({
  site: `https://${site.domain}`,
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory', inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  markdown: { syntaxHighlight: false },
  integrations: [toolRoutes(), svelte()],
  vite: { plugins: [tailwindcss()], build: { modulePreload: false } },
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
      scriptDirective: { hashes: [themeHash, sha(speculation)], resources: ["'self'", "'inline-speculation-rules'"] },
      // style="" attributes (Svelte style: directives, charts) need 'unsafe-inline' in style-src-attr.
      // <style> elements stay hash-only. Remote fonts/images stay blocked by font-src/img-src.
      styleDirective: { resources: ["'self'", { resource: "'unsafe-inline'", kind: 'attribute' }] },
    },
  },
});
