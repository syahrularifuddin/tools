// Debug helper: list the JS a page loads up front, with raw and gzip sizes. Usage: node scripts/page-js.mjs <slug>
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const slug = process.argv[2] ?? '';
const html = fs.readFileSync(`dist/${slug ? slug + '/' : ''}index.html`, 'utf8');
const urls = [...html.matchAll(/(?:src|component-url|renderer-url|href)="(\/_astro\/[^"]+\.js)"/g)].map((m) => m[1]);
const STATIC = /\b(?:import|export)\s*(?:[^"'();]*?\bfrom\s*)?["']((?:\.{1,2}\/|\/)[^"']+\.js)["']/g;
const seen = new Set();
const w = (u) => { if (seen.has(u)) return; seen.add(u); for (const m of fs.readFileSync('dist' + u, 'utf8').matchAll(STATIC)) w(path.posix.resolve(path.posix.dirname(u), m[1])); };
urls.forEach(w);
let t = 0;
for (const u of seen) { const b = fs.readFileSync('dist' + u); const g = zlib.gzipSync(b, { level: 9 }).length / 1024; t += g; console.log(u.padEnd(64), (b.length / 1024).toFixed(1).padStart(6), g.toFixed(1).padStart(6)); }
console.log('total gzip KB', t.toFixed(1));
