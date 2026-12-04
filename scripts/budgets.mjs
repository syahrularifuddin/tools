// Size budgets per page (gzip): JS <= 35 KB, CSS <= 15 KB, HTML <= 15 KB.
// Counts what a page loads up front: module scripts, stylesheets, island components and
// renderers, and every static import they pull in. Lazy import() chunks are not counted.
// An over-budget page fails the build unless DECISIONS.md has a line like:
//   budget-exception: <slug> js=45 (reason)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const dist = process.env.DIST ? path.resolve(process.env.DIST) : path.join(root, 'dist'); // DIST: check a private build
const BUDGET = { js: 35, css: 15, html: 15 };
const gz = (buf) => zlib.gzipSync(buf, { level: 9 }).length / 1024;

const exceptions = {};
for (const m of fs.readFileSync(path.join(root, 'DECISIONS.md'), 'utf8').matchAll(/budget-exception:\s*(\S+)\s+(js|css|html)=(\d+)/g)) {
  (exceptions[m[1]] ??= {})[m[2]] = Number(m[3]);
}

function engineOf(slug) {
  const meta = path.join(root, 'src/tools', slug, 'meta.ts');
  return fs.existsSync(meta) ? fs.readFileSync(meta, 'utf8').match(/\bengine:\s*['"]([\w-]+)['"]/)?.[1] : undefined;
}

const sizeCache = new Map();
function fileGz(url) {
  if (!sizeCache.has(url)) sizeCache.set(url, gz(fs.readFileSync(path.join(dist, url))));
  return sizeCache.get(url);
}

// Static imports only: `import x from "./a.js"`, `import "./a.js"`, `export * from "./a.js"`.
const STATIC = /\b(?:import|export)\s*(?:[^"'();]*?\bfrom\s*)?["']((?:\.{1,2}\/|\/)[^"']+\.js)["']/g;
function jsClosure(url, seen = new Set()) {
  if (seen.has(url)) return seen;
  seen.add(url);
  const src = fs.readFileSync(path.join(dist, url), 'utf8');
  for (const m of src.matchAll(STATIC)) jsClosure(path.posix.resolve(path.posix.dirname(url), m[1]), seen);
  return seen;
}

const pages = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
for (const file of walk(dist).filter((f) => f.endsWith('.html'))) {
  const html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(dist, file);
  const slug = rel === 'index.html' ? '/' : rel.replace(/\/index\.html$/, '').replace(/\.html$/, '');
  const js = new Set();
  const css = new Set();
  for (const m of html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)) jsClosure(m[1], js);
  for (const m of html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g)) jsClosure(m[1], js);
  for (const m of html.matchAll(/\b(?:component-url|renderer-url|before-hydration-url)="([^"]+)"/g)) jsClosure(m[1], js);
  // Inline module scripts may import chunks too.
  for (const m of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) for (const i of m[1].matchAll(STATIC)) jsClosure(i[1], js);
  for (const m of html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)) css.add(m[1]);
  const size = {
    js: [...js].reduce((a, u) => a + fileGz(u), 0),
    css: [...css].reduce((a, u) => a + fileGz(u), 0),
    html: gz(Buffer.from(html)),
  };
  // A preset shares its engine's island, so an engine's exception covers its presets.
  const ex = exceptions[slug] ?? exceptions[engineOf(slug)];
  const over = Object.entries(BUDGET).filter(([k, b]) => size[k] > (ex?.[k] ?? b)).map(([k]) => k);
  pages.push({ slug, ...size, over });
}

pages.sort((a, b) => b.js - a.js);
const f = (n) => n.toFixed(1).padStart(6);
const only = process.argv.includes('--all') ? pages : pages.slice(0, 12);
console.log(`page${' '.repeat(28)}   js KB  css KB  html KB   (gzip; budget ${BUDGET.js}/${BUDGET.css}/${BUDGET.html})`);
for (const p of only) console.log(`${p.slug.padEnd(32)} ${f(p.js)}  ${f(p.css)}  ${f(p.html)}  ${p.over.length ? `OVER: ${p.over.join(',')}` : ''}`);
const failed = pages.filter((p) => p.over.length);
console.log(`${pages.length} pages checked, ${failed.length} over budget.`);
if (failed.length) process.exit(1);
