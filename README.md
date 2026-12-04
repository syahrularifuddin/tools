# Tools

[![Live site](https://img.shields.io/website?url=https%3A%2F%2Ftools.halosyahrul.com&label=tools.halosyahrul.com&up_message=online&down_message=offline)](https://tools.halosyahrul.com)
[![Continuous Integration](https://github.com/syahrularifuddin/tools/actions/workflows/integration.yml/badge.svg?branch=main)](https://github.com/syahrularifuddin/tools/actions/workflows/integration.yml)
[![Deploy](https://github.com/syahrularifuddin/tools/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/syahrularifuddin/tools/actions/workflows/deploy.yml)
![Tools](https://img.shields.io/badge/tools-543-2563eb)
![Categories](https://img.shields.io/badge/categories-20-2563eb)
![Privacy](https://img.shields.io/badge/network_calls-none-16a34a)
![Offline](https://img.shields.io/badge/works-offline-16a34a)
<br>
![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)
![Svelte](https://img.shields.io/badge/Svelte-5-FF3E00?logo=svelte&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Node](https://img.shields.io/badge/node-%E2%89%A522.23-339933?logo=node.js&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F69220?logo=pnpm&logoColor=white)
![Playwright](https://img.shields.io/badge/tested_with-Playwright-2EAD33?logo=playwright&logoColor=white)

543 small utilities in 20 categories (text, developer, data, images, PDF, files, security, design, audio, video, business, finance, dates, QR codes and more) in one fast static site. Everything runs in the browser tab: no backend, no third parties, no network calls from app code. See `/privacy/` on the site, `DECISIONS.md` for the reasoning, and `docs/TOOL_CONTRACT.md` to add a tool.

**Try it: [tools.halosyahrul.com](https://tools.halosyahrul.com)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-dark.png">
  <img alt="Home page: search box, featured tools and the category sidebar" src="docs/screenshots/home.png">
</picture>

## Screenshots

| | |
|---|---|
| [![JSON Formatter](docs/screenshots/json-formatter.png)](https://tools.halosyahrul.com/json-formatter/)<br>**JSON Formatter**: validation, stats, formatted, tree, YAML and CSV output | [![Regex Tester](docs/screenshots/regex-tester.png)](https://tools.halosyahrul.com/regex-tester/)<br>**Regex Tester**: live highlighting, named groups, replace and split |
| [![QR Code Generator](docs/screenshots/qr-code-generator.png)](https://tools.halosyahrul.com/qr-code-generator/)<br>**QR Code Generator**: links, Wi-Fi, contacts and more, PNG or SVG | [![CSS Gradient Generator](docs/screenshots/gradient-generator.png)](https://tools.halosyahrul.com/gradient-generator/)<br>**CSS Gradient Generator**: linear, radial and conic, copy the CSS |
| [![Password Generator](docs/screenshots/password-generator.png)](https://tools.halosyahrul.com/password-generator/)<br>**Password Generator**: `crypto.getRandomValues`, entropy and time to guess | [![Home in dark mode](docs/screenshots/home-dark.png)](https://tools.halosyahrul.com/)<br>**Light and dark themes**, follows the system setting |

## Features

- **Private by design**: no backend, no analytics, no third-party requests. Files you open never leave the tab.
- **Works offline**: a service worker caches the site after the first visit.
- **Fast**: static pages, each tool loads only its own code.
- **Shareable state**: "Copy link with values" keeps inputs after the `#`, which browsers never send to a server.
- **Keyboard first**: press `/` or `⌘K` anywhere to jump to a tool. Favourites and recent tools stay on your device.
- **Accessible**: every tool and page is checked with axe in light and dark mode.

## Run it locally

Requires Node ≥ 22.23.4 and pnpm.

```sh
pnpm install
pnpm build                 # astro build + service worker + .br/.gz files
pnpm preview --host        # http://localhost:4321/ and http://<your-LAN-IP>:4321/
pnpm dev                   # development server (no CSP in dev; always test CSP with build + preview)
```

Astro 7 runs `preview` as a background server. `pnpm exec astro preview status` shows it, `pnpm exec astro preview stop` stops it, `pnpm exec astro preview logs` shows its log.

## Check everything

```sh
pnpm verify
```

Runs, in order: type check (`astro check`), lint (including the privacy rule) and the static scan, unit tests (Vitest), production build, size budgets, dependency check (`DECISIONS.md` list, licences, `pnpm audit`), and the Playwright suites against the production build: smoke + axe for every tool and page in light and dark, the privacy test for every tool, and the offline test.

Search indexing is off (`noindex` + `robots.txt` Disallow). Flip `searchIndexing` in `site.config.mjs` to turn it on.

## Deployment

Same flow as halosyahrul.com and the other apps on the VPS. A push to `main` runs `.github/workflows/deploy.yml`:

1. **Checks** (`integration.yml`, also run on pull requests): type check, lint, static scan, unit tests, build, size budgets, dependency check, then the Playwright suites in 4 shards.
2. **Image**: the `Dockerfile` builds the site with pnpm and copies `dist/` into an `nginx:alpine` image with `deploy/nginx.conf`, pushed to `ghcr.io/syahrularifuddin/tools`.
3. **Roll out** (shared `syahrularifuddin/workflows` `deploy-vps.yml`): copies `deploy/compose.yaml` to `/opt/tools` on the VPS, pulls the image and runs `docker compose up -d`.

The container (`tools-web`) has no public ports. It joins the shared `edge` Docker network, and halosyahrul.com's Caddy terminates HTTPS for `tools.halosyahrul.com` and proxies to it (`tools.{$DOMAIN}` block in that repo's `deploy/Caddyfile`). Security headers, the CSP header for scripts and workers, caching, GET/HEAD-only and the 404 page are set by `deploy/nginx.conf` inside the container, with no access log. The DNS record for `tools.halosyahrul.com` points at the VPS.

Repository secrets (Settings → Secrets and variables → Actions): `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, optionally `VPS_PORT` and `VPS_TARGET_PATH`, the same as the other app repos. To redeploy without a code change: Actions → Deploy → Run workflow.

Open pages pick up a new version on their next navigation (the service worker cache is versioned by content hash).

### Verify the headers

```sh
curl -sI https://tools.halosyahrul.com/ | sed -n '1p;/^strict-transport/Ip;/^content-security/Ip;/^referrer/Ip;/^x-content-type/Ip;/^cross-origin/Ip;/^permissions/Ip;/^cache-control/Ip'
curl -sI https://tools.halosyahrul.com/_astro/$(ls dist/_astro | grep '\.js$' | head -1) | grep -i cache-control   # immutable
curl -sI https://tools.halosyahrul.com/sw.js | grep -i content-security-policy                                     # full policy, connect-src 'self'
curl -sI -H 'Accept-Encoding: gzip' https://tools.halosyahrul.com/ | grep -i content-encoding                    # gzip
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://tools.halosyahrul.com/                                  # 405
```

Then open the site, press F12 → Network, use a tool, and confirm every request goes to tools.halosyahrul.com and typing adds none.
