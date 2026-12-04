// Static privacy checks that complement the lint rule:
//  - no remote URL appears in src/ outside a small allow-list (XML namespaces, example domains);
//  - shipped JS (dist/_astro, including dependencies) contains no network API call and no remote
//    URL outside the same allow-list plus a few known namespace/doc strings in dependencies.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
// Also allows any subdomain of the reserved example domains (RFC 2606, including the .example TLD), and a bare scheme in prose ("https://" or "https://…").
// No userinfo: `https://example.com@evil.io/` is a request to evil.io.
const ALLOW = /^https?:\/\/(?![^/\s]*@)(www\.w3\.org\/|([a-z0-9-]+\.)*example(\.(com|org|net))?(?!\.?[a-z0-9-])|…|$)/;
// URLs built from user input or a fixed host, shown as text (never loaded). Exact count per file, so a new one needs review here.
const TEMPLATE_OK = {
  'src/tools/github-url-parser/logic.ts': 2, // github.com links for the parsed repo
  'src/tools/mock-data-generator/logic.ts': 1, // example.* sample URLs
  'src/tools/qr-code-generator/logic.ts': 1, // adds https:// to a typed address
  'src/tools/url-parser/logic.ts': 1,
  'src/tools/utm-builder/logic.ts': 1,
};
// Shipped dependencies only: XML namespaces and URLs inside error/help text and metadata strings.
const VENDOR_URL = new RegExp('^https?://(' + [
  'www\\.w3\\.org/', 'schemas\\.openxmlformats\\.org/', 'schemas\\.microsoft\\.com/office/', 'schemas\\.zwobble\\.org/mammoth/', // docx namespaces (mammoth)
  'purl\\.oclc\\.org/ooxml/', 'purl\\.org/dc/', 'ns\\.adobe\\.com/', 'www\\.xfa\\.org/schema/', 'www\\.aiim\\.org/pdfa/', // XMP / XFA / PDF/A namespaces
  'svelte\\.dev/e/', // Svelte error-code docs
  'github\\.com/Hopding/pdf-lib$', 'github\\.com/markedjs/marked\\.$', 'stuk\\.github\\.io/jszip/documentation/', 'rolldown\\.rs/in-depth/', // producer string, error text
  'json-schema\\.org/draft/', // $schema id written into generated JSON Schema
  'foo\\.bar$', // pdf.js: base for new URL() parsing, never fetched
  '\\$\\{', // template-built: our own are checked in src above (TEMPLATE_OK), and fetching needs NET
].join('|') + ')');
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
  let templates = 0;
  for (const m of text.matchAll(/https?:\/\/[^\s"'`<>)]+/g)) {
    if (ALLOW.test(m[0])) continue;
    if (m[0].startsWith('https://${') && ++templates <= (TEMPLATE_OK[path.relative(root, f)] ?? 0)) continue;
    console.error(`remote URL in ${path.relative(root, f)}: ${m[0]}`);
    bad++;
  }
}

// Vendor chunks that contain network code paths our code never reaches. Each is documented in
// DECISIONS.md (Runtime dependencies): pdf.js can load a PDF from a URL, but we only pass bytes,
// and the page CSP (connect-src 'self') would block another origin anyway. Matched by chunk name
// (pdf.*.js, pdf.worker.min-*.js) and a pdf.js-only marker: our own pdf.ts chunks share the name,
// our pdfjs.ts loader shares the markers, neither gets both.
const VENDOR = [{ name: 'pdf.js', file: /^pdf(\.worker\.min)?[-.]/, marker: /WorkerMessageHandler/ }];
const dist = path.join(root, 'dist/_astro');
if (fs.existsSync(dist)) for (const f of walk(dist).filter((x) => /\.m?js$/.test(x))) {
  const text = fs.readFileSync(f, 'utf8');
  for (const u of text.matchAll(/https?:\/\/[^\s"'`<>)\\]+/g)) {
    if (ALLOW.test(u[0]) || VENDOR_URL.test(u[0])) continue;
    console.error(`remote URL in shipped ${path.relative(root, f)}: ${u[0]}`); bad++;
  }
  const m = text.match(NET);
  if (!m) continue;
  const v = VENDOR.find((x) => x.file.test(path.basename(f)) && x.marker.test(text));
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
console.log('check-static: no remote URLs in src or shipped JS, no network APIs in shipped JS');
