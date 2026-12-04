# Decisions

Choices made while building Tools, and why. Add to the relevant section; keep entries short.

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
- **Prefetch with Speculation Rules, not Astro's prefetch script.** A `<script type="speculationrules">` prefetches same-origin links on hover (`eagerness: moderate`) with zero JS shipped. Its hash is in `script-src` (no `'inline-speculation-rules'` keyword needed). Browsers without support simply don't prefetch; pages are small and cached offline after the first visit.
- **Lint rule** (`eslint.config.js`) bans `fetch`, XHR, WebSocket, EventSource, WebRTC, `sendBeacon`, `importScripts`, `eval`, `new Function`, `window.open`, form `submit()`, writes to `location`, remote `import`, `<iframe>/<embed>/<object>`, `action=`/`ping=` attributes and remote `src`/`href` literals in Svelte. Reading the URL goes through `lib/url.ts`; same-origin navigation through `lib/nav.ts` (the only `eslint-disable` for location).
- **`scripts/check-static.mjs`** also fails on any remote URL in `src/` (outside XML namespaces and example domains) and on any network API in the shipped `dist/_astro/*.js`, which covers dependency code the lint rule never sees.
- **Privacy test exception:** after typing, the only new requests allowed are our own lazily loaded `/_astro/*.js` chunks (for example the QR encoder). Everything else must be zero.
- **Inputs are kept as strings** (what the user typed) in tool state, so a link fragment or remembered input restores exactly what was on screen.

### v2 (the rest of JellyKit)

- **Left out on purpose:** HTTP client (it exists to make network requests), JavaScript playground (needs `eval` or a script-running iframe), PPTX to PDF (no local renderer small enough to ship).
- **Identifier URLs are built from parts.** The JSON Schema tool writes the standard `$schema` identifier (a name, never requested) with `join('/')` so the source scan stays strict instead of allow-listing json-schema.org.
- **HTML/CSS playgrounds** render into a shadow root (no iframe) only after DOMPurify (loaded on first use) and a hook strip every non-local `src`/`href`/`data` and CSS `url()`; scripts, frames, forms and media tags are forbidden.
- **Recorders** need `microphone`, `display-capture` and `fullscreen` (same origin) in the deploy Permissions-Policy; each asks only after a button press.

### Hardening after the Phase 3 privacy audit

- **WebRTC is not blocked by CSP, by choice.** The `webrtc 'block'` directive exists in the CSP spec, but Chrome doesn't implement it and logs "Unrecognized Content-Security-Policy directive" on every page. That console error fails the Playwright error watcher and costs Lighthouse Best Practices 4 points. WebRTC is kept out by the lint rule (`RTCPeerConnection`, `webkitRTCPeerConnection`, `RTCDataChannel` and computed access to globals are banned) and by `check-static`, which scans the shipped JS, dependencies included. `postbuild.mjs` still fails the build if a page has no CSP meta. Add the directive to the meta and headers once Chrome supports it.
- **Workers and the service worker get a header CSP.** A worker takes its policy from its own response, not the page's meta tag, so `deploy/nginx.conf` sends a full policy (`default-src 'self'; connect-src 'self'; …`) on `/_astro/*.js` and `/sw.js`.
- **Inline scripts come after the CSP meta.** Astro puts the CSP `<meta>` at the end of `<head>`, so the theme script and the speculation rules are the first elements of `<body>`. They are still parser-blocking and run before anything paints. Locally (`astro preview`) there is no header; the static scan and the worker code review cover that gap.
- **Navigation cannot be limited by CSP** (no `navigate-to` in browsers). The lint rule bans every way to set a URL from code except `lib/nav.ts` (same-origin only), and the Playwright privacy test records every main-frame navigation and fails on one that leaves the origin.
- **Lint and static scan cover aliases.** Computed access (`window['fet'+'ch']`), `top`/`parent`/`opener`/`frames`, `atob`, `.location`, `.open(`, assigning `src`/`href`/`srcset`/`ping`/`action`, `setAttribute` of URL attributes and `new Image` are banned in `src/`; `check-static` also scans `.astro` inline scripts, protocol-relative URLs and the inline scripts and remote attributes of every built HTML file.
- **Settings import is an allow-list.** Only `settings`, `fav`, `recent`, `remember`, `holidays`, `sidebar` and `in:<slug>` keys are accepted, slugs are validated, and lists are type-checked.
- **"Copy link with values" copies, it does not rewrite the address bar.** Values reach the URL only on the clipboard, so they don't end up in history or in the tab title bar by accident.
- **Permissions-Policy** denies everything except `camera=(self)` (QR scanner, webcam recorder and photo), `screen-wake-lock=(self)` (timers keep the screen on), `clipboard-write=(self)` (copy buttons), and since v2 `microphone=(self)` (voice and webcam recorders), `display-capture=(self)` (screen recorder) and `fullscreen=(self)` (PDF presentation). The prompt asked for camera only; the others are needed by features the prompt asked for. Each is requested only after a click, and recordings never leave the tab.
- **Error pages carry the same headers.** In nginx the 404 page is served through `location /` and the 405 through a named location, both repeating the header set.

## Deployment

- **Same pipeline as the other apps on the VPS** (halosyahrul.com, vim-game): Docker image on GHCR, the shared `deploy-vps.yml`, a compose stack on the `edge` network behind halosyahrul.com's Caddy. Replaces the earlier hand-run rsync script and standalone Caddy/nginx TLS configs.
- **Headers live in the container's nginx**, not in the shared Caddyfile, so this repo owns its own CSP, Permissions-Policy and caching and the routing block elsewhere stays a plain `reverse_proxy`.
- **gzip only from the container.** Stock `nginx:alpine` has no brotli module, so the `.br` files from the build are unused; `gzip_static` serves the `.gz` ones.
- **Own CI workflow** instead of the shared `js.yml`, which installs with npm or Bun only; this repo uses pnpm.

## Speed

- **Svelte runtime is ~20 KB gzip** of every tool page's JS (it is one shared chunk holding every runtime feature any island uses). That leaves about 12 KB for the tool, the shared components and the shell. Secondary views stay in the same island; lazy-loading a component costs more runtime (`{#await}`) than it saves.
- **Icons**: Lucide (ISC) SVGs inlined at build time in Astro (`Icon.astro` reads the file), and as build-time-prepped string modules in islands (`lib/icons.ts`, see below).
- **System font stack.** The reference uses a proprietary geometric face; a system stack costs 0 bytes and the type scale, weights and tracking carry the look.
- **No CSS inlining** (`build.inlineStylesheets: 'never'`): one shared, cacheable stylesheet (~8 KB gzip).
- **Chunking** (`astro.config.mjs`): a `core` chunk (Svelte runtime, the seven common form components, num/money/tool-state/clipboard/url, the Astro Svelte renderer) and a `shell` chunk (storage + import() helper) that every page loads. Pages without an island (home, categories) load only the shell, ~3.5 KB. Measured alternatives: pulling Toggle into core (+0.3 KB on every page to save 0.6 on 23), one shared icons chunk (worse on most pages), a runtime-only core (rolldown pulls the same runtime in through the `svelte/internal/client` barrel, so no change).
- **Island icons** are prepped at build time (plugin `lucide-icons` in `astro.config.mjs`: comment, size and xmlns stripped) and `lib/icons.ts` re-exports each as its own module, so a page carries only the icons it uses; copy/check live in core with CopyButton.
- **Intl formatters are cached** (`lib/num.ts`, like `lib/money.ts`): `parseNum` built a NumberFormat per call, so 10,000 pasted numbers cost ~170 ms per keystroke; now ~20 ms.
- **No load-time layout shift from client-only results**: worker tools (factorial, prime checker) compute their default in the component so the prerendered page shows it; random tools draw once at render too and redraw on mount; clocks (unix-timestamp, countdown, relative-time) prerender the same cards with dashes.
- **import() helper**: Vite's 1.8 KB preload helper is replaced by a 0.3 KB one that only loads CSS deps; JS preload lists are dropped (what they name is already on the page).
- **Lazy-loading the amortization table**: first judged not worth it (a lazily imported component needs Svelte's dynamic-component block). Since v2 many tools load their UI lazily, so that block is in core anyway, and the schedule table now loads when its tab opens.
- **v2 size work**: the shared core chunk only holds Svelte features most tools need. Lint forbids `use:` actions, `{#await}` and `$state.snapshot`, because one tool using any of them put that runtime module into core for every page. Heavy tools ship a small first screen and `import()` the rest: file tools show the picker and load the editor with the first file; generators load drawing/export code after mount; downloads, file helpers, colour names and big data tables load on use. DataTable loads its CSV writer on click.
- Budget exceptions (read by `scripts/budgets.mjs`; an engine's exception covers its presets). The 35.0–35.3 KB ones crossed the line after the final review's fixes added about 0.25 KB to the shared core (remember-inputs guard, scrolling segmented control, money rounding):
  - budget-exception: loan-calculator js=37 (one island for loan, EMI and mortgage with chart and tabs shown on load; 36.1 KB, Svelte runtime is 21 KB of it)
  - budget-exception: working-days js=36 (35.5 KB: date library shared with 12 date tools, holiday import/export with four icons)
  - budget-exception: encoder js=39 (one engine for 18 encode/decode presets; each preset's format is shown on load, so every codec ships up front; 38.1 KB)
  - budget-exception: invoice-generator js=38 (one island for the form and the live document preview of 10 document types; 37.0 KB)
  - budget-exception: curl-converter js=36 (request parser plus four code generators shown on load; 35.3 KB after the big-number-safe JSON body check)
  - budget-exception: markdown-editor js=36 (Markdown toolbar, stats and live preview; 35.2 KB after the debounced render and link hardening)
  - budget-exception: encrypt-file js=36 (encrypt and decrypt in one island; 35.2 KB)
  - budget-exception: key-pair-generator js=36 (RSA, EC and Ed25519 keys in PEM, JWK and OpenSSH formats; 35.1 KB)
  - budget-exception: social-image-maker js=36 (one canvas editor for 11 social image sizes; 35.0 KB)
  - budget-exception: markdown-formatter js=36 (35.0 KB; the Markdown parser loads with the page so formatting is instant)
  - budget-exception: / html=16 (the home page links every tool by name so the catalog works without JS; 543 tools, 15.2 KB with one bare `<li><a>` per tool)

## Runtime dependencies

Only these ship to the browser. Each one was read for network use; none makes requests.

- `astro` — island hydration loader (a few hundred bytes inline). No network calls; prefetch is not used.
- `@astrojs/svelte` — the 0.5 KB client renderer that mounts Svelte islands. No network calls.
- `svelte` — UI runtime for the tool islands. Its error messages contain svelte.dev doc links as plain strings; nothing requests them.
- `uqr` — QR encoder (MIT, ~8 KB gzip), loaded with `import()` only on QR pages. Pure computation.
- `jsbarcode` — 1D barcode rendering (MIT), lazy on barcode pages. Draws to SVG/canvas, no requests.
- `jsqr` — QR decoder (Apache-2.0), lazy fallback on the scanner page where `BarcodeDetector` is missing. Pure computation on pixel data.

v2 catalog (the rest of the JellyKit categories). Every one is loaded with `import()` only on the pages that need it, and only gets bytes the user supplied (never a URL):

- `fflate` — ZIP read/write and gzip (MIT, ~8 KB gzip). Pure computation; used for "download all as ZIP" and the archive tools.
- `@cantoo/pdf-lib` — create and edit PDFs (MIT). A maintained fork of pdf-lib that adds encryption, needed for protect/unlock/permissions. Pure computation on bytes.
- `pdfjs-dist` — render PDF pages and read their text (Apache-2.0). Large (~300 KB gzip plus its worker), so only PDF pages load it, after a file is chosen. Its loader contains fetch code for URL sources; we only ever pass `data` (bytes), never a URL, run it with `isEvalSupported: false`, and its worker is a same-origin file. `check-static` allows network identifiers in its chunks only (see Privacy).
- `yaml` — YAML parse/stringify (ISC). Pure computation.
- `marked` — Markdown to HTML (MIT). Output always goes through DOMPurify before it touches the DOM.
- `dompurify` — HTML sanitiser (dual MPL-2.0 OR Apache-2.0; used under Apache-2.0). Strips scripts, handlers and remote-loading attributes from Markdown/HTML previews.
- `turndown` — HTML to Markdown (MIT). Works on a detached, sanitised DOM.
- `diff` — text diff (BSD-3-Clause). Pure computation.
- `sql-formatter` — SQL pretty-printer for many dialects (MIT). Pure computation.
- `gifenc` — GIF encoder (MIT, ~3 KB). Pure computation on pixel data.
- `mammoth` — DOCX to HTML (BSD-2-Clause), Word-to-PDF only. Reads the file's bytes; its HTML goes through DOMPurify; images become data: URLs.

Build-time only (not shipped): `tailwindcss`, `@tailwindcss/vite`, `typescript`, `lucide-static` (SVG source files), test and lint tooling.
