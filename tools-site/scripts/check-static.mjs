// Static privacy checks that complement the lint rule:
//  - no remote URL appears in src/ outside a small allow-list (XML namespaces, example domains);
//  - shipped JS (dist/_astro, including dependencies) contains no network API call.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const ALLOW = /^https?:\/\/(\$\{|www\.w3\.org\/|example\.(com|org)|(www\.)?example\.(com|org))/;
let bad = 0;

for (const f of walk(path.join(root, 'src'))) {
  if (/\.test\.ts$|\/generated\//.test(f)) continue;
  const text = fs.readFileSync(f, 'utf8');
  for (const m of text.matchAll(/https?:\/\/[^\s"'`<>)]+/g)) {
    if (ALLOW.test(m[0])) continue;
    console.error(`remote URL in ${path.relative(root, f)}: ${m[0]}`);
    bad++;
  }
}

const NET = /\b(fetch\s*\(|XMLHttpRequest|sendBeacon|new WebSocket|new EventSource|RTCPeerConnection|importScripts\s*\()/;
const dist = path.join(root, 'dist/_astro');
if (fs.existsSync(dist)) for (const f of walk(dist).filter((x) => x.endsWith('.js'))) {
  const m = fs.readFileSync(f, 'utf8').match(NET);
  if (m) { console.error(`network API "${m[0]}" in shipped ${path.relative(root, f)}`); bad++; }
}

if (bad) { console.error(`check-static: ${bad} problem(s)`); process.exit(1); }
console.log('check-static: no remote URLs in src, no network APIs in shipped JS');
