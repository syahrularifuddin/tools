# Decisions

Choices made while building Halo Tools, and why. Add to the relevant section; keep entries short.

## Stack

- **Astro 7.4 (static output) + Svelte 5 islands + Tailwind CSS 4 (Vite plugin).** As specified. Every page is prerendered; a tool page hydrates one island (`client:load`) and nothing else.
- **TypeScript 6.0, not 7.0.** TS 7 is the current npm major, but `@astrojs/check`, `svelte-check`, `@astrojs/svelte` and `typescript-eslint` all declare `typescript: ^5 || ^6` (or `<6.1`). 6.0.x is the newest version the checkers support.
- **Node 26 / pnpm 12** on the build machine. Astro needs Node ≥ 22.23.4 (`engines` in package.json).
- **Playwright uses the installed Google Chrome** (`channel: 'chrome'`), so no browser download is needed to run the tests.
- **Telemetry off:** `astro telemetry disable` was run, and every script sets `ASTRO_TELEMETRY_DISABLED=1` (also set it in CI/deploy shells). Vite, Svelte, Tailwind and Playwright have no telemetry.

## Routing and hydration

- **One generated `.astro` page per tool.** Astro cannot hydrate a component picked at runtime: the directives reference says "Hydration directives are not supported when using dynamic tags", so `[slug].astro` with `<C client:load/>` from a map is out. `scripts/tool-routes.mjs` is a small Astro integration that, at `astro:config:setup`, writes `src/generated/<slug>.astro` (5 lines: import the layout, import the engine's `Tool.svelte`, render it with `client:load`) and `injectRoute`s it at `/<slug>/`. The folder is gitignored and rebuilt on every dev/build. Adding a tool never touches a shared file.
- **Presets.** A folder with `meta.ts` but no `Tool.svelte` is a preset; `meta.ts` names the `engine` folder and the `props` to pass (for example `{ family: 'length' }`). The generator reads `engine:` from the source with a regex because it runs before Vite can load TypeScript.
- **No `<ClientRouter />`.** Native cross-document view transitions (`@view-transition { navigation: auto }`) instead, which also keeps Astro's CSP working.

## Privacy and CSP

- **Astro's built-in hash CSP (`security.csp`).** Emitted as a `<meta>` tag with hashes for every bundled and hydration script. Extra directives: `default-src 'self'`, `connect-src 'self'`, `img-src 'self' data: blob:`, `media-src 'self' blob:`, `font-src 'self'`, `worker-src 'self'`, `manifest-src 'self'`, `frame-src 'none'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`.
- **The pre-paint theme script is hashed by hand.** Astro hashes only scripts it processes, not `is:inline` ones (verified in the build output). `src/lib/theme-inline.js` is read by `astro.config.mjs`, hashed, passed in `scriptDirective.hashes`, and inlined with `set:html` so the bytes match.
- **`style-src-attr 'unsafe-inline'`.** Svelte `style:` directives and SVG charts render `style=""` attributes, which a hash-only `style-src` blocks. Only the attribute scope is relaxed (`styleDirective.resources` with `kind: 'attribute'`); `<style>` elements stay hash-only. CSS cannot reach the network anyway because `img-src` and `font-src` are `'self'`.
- **Prefetch with Speculation Rules, not Astro's prefetch script.** A `<script type="speculationrules">` prefetches same-origin links on hover (`eagerness: moderate`) with zero JS shipped. Its hash plus `'inline-speculation-rules'` are in `script-src`. Browsers without support simply don't prefetch; pages are small and cached offline after the first visit.
- **Lint rule** (`eslint.config.js`) bans `fetch`, XHR, WebSocket, EventSource, WebRTC, `sendBeacon`, `importScripts`, `eval`, `new Function`, `window.open`, form `submit()`, writes to `location`, remote `import`, `<iframe>/<embed>/<object>`, `action=`/`ping=` attributes and remote `src`/`href` literals in Svelte. Reading the URL goes through `lib/url.ts`; same-origin navigation through `lib/nav.ts` (the only `eslint-disable` for location).
- **`scripts/check-static.mjs`** also fails on any remote URL in `src/` (outside XML namespaces and example domains) and on any network API in the shipped `dist/_astro/*.js`, which covers dependency code the lint rule never sees.
- **Privacy test exception:** after typing, the only new requests allowed are our own lazily loaded `/_astro/*.js` chunks (for example the QR encoder). Everything else must be zero.
- **Inputs are kept as strings** (what the user typed) in tool state, so a link fragment or remembered input restores exactly what was on screen.

### Hardening after the Phase 3 privacy audit

- **WebRTC is blocked by CSP.** Astro rejects the `webrtc` directive, so `scripts/postbuild.mjs` inserts `webrtc 'block';` into every page's CSP meta (and fails the build if a page has no CSP). The server header carries it too.
- **Workers and the service worker get a header CSP.** A worker takes its policy from its own response, not the page's meta tag, so `deploy/Caddyfile` and `deploy/nginx.conf` send a full policy (`default-src 'self'; connect-src 'self'; …`) on `/_astro/*.js` and `/sw.js`. Locally (`astro preview`) there is no header; the static scan and the worker code review cover that gap.
- **Navigation cannot be limited by CSP** (no `navigate-to` in browsers). The lint rule bans every way to set a URL from code except `lib/nav.ts` (same-origin only), and the Playwright privacy test records every main-frame navigation and fails on one that leaves the origin.
- **Lint and static scan cover aliases.** Computed access (`window['fet'+'ch']`), `top`/`parent`/`opener`/`frames`, `atob`, `.location`, `.open(`, assigning `src`/`href`/`srcset`/`ping`/`action`, `setAttribute` of URL attributes and `new Image` are banned in `src/`; `check-static` also scans `.astro` inline scripts, protocol-relative URLs and the inline scripts and remote attributes of every built HTML file.
- **Settings import is an allow-list.** Only `settings`, `fav`, `recent`, `remember`, `holidays`, `sidebar` and `in:<slug>` keys are accepted, slugs are validated, and lists are type-checked.
- **"Copy link with values" copies, it does not rewrite the address bar.** Values reach the URL only on the clipboard, so they don't end up in history or in the tab title bar by accident.
- **Permissions-Policy** denies everything except `camera=(self)` (QR scanner), `screen-wake-lock=(self)` (timers keep the screen on) and `clipboard-write=(self)` (copy buttons). The prompt asked for camera only; the other two are needed by features the prompt asked for.
- **Error pages carry the same headers.** In Caddy the header set is a snippet imported both in the site and in `handle_errors`.

## Speed

- **Svelte runtime is ~20 KB gzip** of every tool page's JS (it is one shared chunk holding every runtime feature any island uses). That leaves about 12 KB for the tool, the shared components and the shell. Secondary views stay in the same island; lazy-loading a component costs more runtime (`{#await}`) than it saves.
- **Icons**: Lucide (ISC) SVGs inlined at build time in Astro (`Icon.astro` reads the file), and as raw-string imports with `/* @__PURE__ */` exports in islands (`lib/icons.ts`), so a bundle carries only the icons it uses.
- **System font stack.** The reference uses a proprietary geometric face; a system stack costs 0 bytes and the type scale, weights and tracking carry the look.
- **No CSS inlining** (`build.inlineStylesheets: 'never'`): one shared, cacheable stylesheet (~8 KB gzip).
- Budget exceptions (read by `scripts/budgets.mjs`):
  - budget-exception: compound-interest js=37 (growth chart and year table on one island; Svelte runtime is 20 KB of it)
  - budget-exception: styleguide js=40 (demo page that mounts every shared component at once)

## Runtime dependencies

Only these ship to the browser. Each one was read for network use; none makes requests.

- `astro` — island hydration loader (a few hundred bytes inline). No network calls; prefetch is not used.
- `@astrojs/svelte` — the 0.5 KB client renderer that mounts Svelte islands. No network calls.
- `svelte` — UI runtime for the tool islands. Its error messages contain svelte.dev doc links as plain strings; nothing requests them.
- `uqr` — QR encoder (MIT, ~8 KB gzip), loaded with `import()` only on QR pages. Pure computation.
- `jsbarcode` — 1D barcode rendering (MIT), lazy on barcode pages. Draws to SVG/canvas, no requests.
- `jsqr` — QR decoder (Apache-2.0), lazy fallback on the scanner page where `BarcodeDetector` is missing. Pure computation on pixel data.

Build-time only (not shipped): `tailwindcss`, `@tailwindcss/vite`, `typescript`, `lucide-static` (SVG source files), test and lint tooling.
