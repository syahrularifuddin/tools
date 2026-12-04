# Tools

543 small utilities in 20 categories (text, developer, data, images, PDF, files, security, design, audio, video, business, finance, dates, QR codes and more) in one fast static site. Everything runs in the browser tab: no backend, no third parties, no network calls from app code. See `/privacy/` on the site, `DECISIONS.md` for the reasoning, and `docs/TOOL_CONTRACT.md` to add a tool.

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

## Deploy to your VPS

The site is a folder of static files. Nothing runs on the server except the web server.

### 1. DNS

Create an `A` record (and `AAAA` if your VPS has IPv6) for `tools.halosyahrul.com` pointing at the VPS. Wait until `dig +short tools.halosyahrul.com` returns the VPS address.

### 2. Server config

**Caddy (recommended, automatic HTTPS):**

```sh
sudo mkdir -p /var/www/tools.halosyahrul.com/dist
sudo chown -R $USER /var/www/tools.halosyahrul.com
sudo cp deploy/Caddyfile /etc/caddy/Caddyfile      # or `import` it from your existing Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

**nginx (alternative):** copy `deploy/nginx.conf` to `/etc/nginx/sites-available/tools.halosyahrul.com`, link it into `sites-enabled`, get a certificate with `sudo certbot certonly --webroot -w /var/www/tools.halosyahrul.com/dist -d tools.halosyahrul.com` (or `--nginx`), then `sudo nginx -t && sudo systemctl reload nginx`. `brotli_static` needs the ngx_brotli module; delete that line if you don't have it (gzip still works).

Both configs: HTTPS + HSTS, precompressed brotli/gzip, `immutable` caching for `/_astro/*` and `no-cache` for everything else, a `frame-ancestors 'none'` CSP header on pages and a full CSP header on scripts (Web Workers and the service worker take their policy from it), `Referrer-Policy: no-referrer`, `nosniff`, `COOP: same-origin`, a Permissions-Policy that denies everything except camera, microphone, screen capture, fullscreen, screen wake lock and clipboard writes (same origin), 405 (with `Allow`) for methods other than GET/HEAD, the same headers on 404 and 405 responses, and no access log.

### 3. First deploy

From this folder on your machine:

```sh
DEPLOY_HOST=you@your-vps DEPLOY_PATH=/var/www/tools.halosyahrul.com ./deploy/deploy.sh
```

It installs exact dependencies from the lockfile, builds, and rsyncs `dist/` (hashed assets first, then pages, deleting files that no longer exist). Set `DEPLOY_SSH_PORT` if SSH is not on 22.

### 4. Updating

Pull or edit, run `pnpm verify`, then run the same `deploy.sh` command. Open pages pick up the new version on their next navigation (the service worker cache is versioned by content hash).

### 5. Verify the headers

```sh
curl -sI https://tools.halosyahrul.com/ | sed -n '1p;/^strict-transport/Ip;/^content-security/Ip;/^referrer/Ip;/^x-content-type/Ip;/^cross-origin/Ip;/^permissions/Ip;/^cache-control/Ip'
curl -sI https://tools.halosyahrul.com/_astro/$(ls dist/_astro | grep '\.js$' | head -1) | grep -i cache-control   # immutable
curl -sI https://tools.halosyahrul.com/sw.js | grep -i content-security-policy                                     # full policy, connect-src 'self'
curl -sI -H 'Accept-Encoding: br' https://tools.halosyahrul.com/ | grep -i content-encoding                      # br
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://tools.halosyahrul.com/                                  # 405
```

Then open the site, press F12 → Network, use a tool, and confirm every request goes to tools.halosyahrul.com and typing adds none.
