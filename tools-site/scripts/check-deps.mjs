// Runtime dependencies must be listed (with a reason) in DECISIONS.md under "Runtime dependencies",
// and every shipped package must have a permissive licence.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const decisions = fs.readFileSync(path.join(root, 'DECISIONS.md'), 'utf8');
const section = decisions.split(/^## /m).find((s) => s.startsWith('Runtime dependencies')) ?? '';
const listed = new Set([...section.matchAll(/^- `([^`]+)`/gm)].map((m) => m[1]));
const OK = /^(MIT|ISC|Apache-2\.0|BSD-2-Clause|BSD-3-Clause|0BSD|BlueOak-1\.0\.0|CC0-1\.0|Unlicense)$/;
const pkgJson = (name) => JSON.parse(fs.readFileSync(path.join(root, 'node_modules', name, 'package.json'), 'utf8'));
let bad = 0;
const deps = Object.keys(pkg.dependencies ?? {});
for (const d of deps) {
  if (!listed.has(d)) { console.error(`runtime dependency "${d}" has no entry in DECISIONS.md`); bad++; }
  const lic = pkgJson(d).license;
  // SPDX "A OR B": fine when any alternative is on the allow-list (DOMPurify is MPL-2.0 OR Apache-2.0).
  const alts = String(lic).replace(/[()]/g, '').split(/\s+OR\s+/);
  if (!alts.some((a) => OK.test(a.trim()))) { console.error(`"${d}" licence ${lic} is not on the allow-list`); bad++; }
}
for (const l of listed) if (!deps.includes(l)) { console.error(`DECISIONS.md lists "${l}" but package.json does not depend on it`); bad++; }
const lucide = pkgJson('lucide-static').license;
if (!OK.test(lucide)) { console.error(`lucide-static licence ${lucide}`); bad++; }
if (bad) process.exit(1);
console.log(`check-deps: ${deps.length} runtime dependencies, all documented and permissively licensed`);
