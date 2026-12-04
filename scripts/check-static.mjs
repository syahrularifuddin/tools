// Static privacy checks that complement the lint rule:
//  - no remote URL appears in src/ outside a small allow-list (XML namespaces, example domains);
//  - shipped JS (dist/_astro, including dependencies) contains no network API call.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
// Also allows any subdomain of the reserved example domains (RFC 2606, including the .example TLD), and a bare scheme in prose ("https://" or "https://…").
const ALLOW = /^https?:\/\/(\$\{|www\.w3\.org\/|([a-z0-9-]+\.)*example(\.(com|org|net))?(?!\.?[a-z0-9-])|…|$)/;
// Also catches minified/aliased forms: `.fetch`, `fetch)`, `(0,globalThis.fetch)(`.
const NET = /\b(fetch\s*\(|\.fetch\b|\bfetch\)|XMLHttpRequest|sendBeacon|WebSocket|EventSource|RTCPeerConnection|webkitRTC|RTCDataChannel|WebTransport|importScripts\s*\()/;
let bad = 0;

for (const f of walk(path.join(root, 'src'))) {
  if (/\.test\.ts$|\/generated\//.test(f)) continue;
  const text = fs.readFileSync(f, 'utf8');
  // Protocol-relative URLs in markup or strings: src="//host", '//host.tld/…'
  for (const m of text.matchAll(/(?:=\s*|["'`(])\/\/[a-z0-9-]+\.[a-z]{2,}/gi)) {
    console.error(`protocol-relative URL in ${path.relative(root, f)}: ${m[0]}`);
    bad++;
  }
  // .astro files are not linted: their inline <script> bodies must not touch the network.
  if (f.endsWith('.astro')) for (const m of text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    const hit = m[1].match(NET);
    if (hit) { console.error(`network API "${hit[0]}" in a <script> in ${path.relative(root, f)}`); bad++; }
  }
  for (const m of text.matchAll(/https?:\/\/[^\s"'`<>)]+/g)) {
    if (ALLOW.test(m[0])) continue;
    console.error(`remote URL in ${path.relative(root, f)}: ${m[0]}`);
    bad++;
  }
}

// Vendor chunks that contain network code paths our code never reaches. Each is documented in
// DECISIONS.md (Runtime dependencies): pdf.js can load a PDF from a URL, but we only pass bytes,
// and the page CSP (connect-src 'self') would block another origin anyway.
const VENDOR = [{ name: 'pdf.js', marker: /pdfjsVersion|GlobalWorkerOptions|PDFWorkerUtil|pdfjsWorker|WorkerMessageHandler/ }];
const dist = path.join(root, 'dist/_astro');
if (fs.existsSync(dist)) for (const f of walk(dist).filter((x) => /\.m?js$/.test(x))) {
  const text = fs.readFileSync(f, 'utf8');
  const m = text.match(NET);
  if (!m) continue;
  const v = VENDOR.find((x) => x.marker.test(text));
  if (v) { console.log(`check-static: allowed vendor chunk (${v.name}) ${path.relative(root, f)}`); continue; }
  console.error(`network API "${m[0]}" in shipped ${path.relative(root, f)}`); bad++;
}
// Built HTML: inline scripts, and no remote or protocol-relative src/href/action.
const distRoot = path.join(root, 'dist');
if (fs.existsSync(distRoot)) for (const f of walk(distRoot).filter((x) => x.endsWith('.html'))) {
  const html = fs.readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    const hit = m[1].match(NET);
    if (hit) { console.error(`network API "${hit[0]}" in inline script of ${path.relative(root, f)}`); bad++; }
  }
  for (const m of html.matchAll(/\b(?:src|href|action|srcset|poster|data)=["']?((?:https?:)?\/\/[^"'\s>]+)/gi)) {
    if (ALLOW.test(m[1])) continue; // XML namespaces, reserved example domains in sample text
    console.error(`remote reference in ${path.relative(root, f)}: ${m[1]}`); bad++;
  }
}

if (bad) { console.error(`check-static: ${bad} problem(s)`); process.exit(1); }
console.log('check-static: no remote URLs in src, no network APIs in shipped JS');
