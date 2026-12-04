// Full check for a subset of tools, safe to run while other agents work:
// builds into a private directory, serves it, and runs unit tests, lint, the smoke test and
// the privacy test for just these slugs.
// Usage: node scripts/agent-check.mjs <slug> [slug...]
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const slugs = process.argv.slice(2);
if (!slugs.length) { console.error('usage: node scripts/agent-check.mjs <slug> [slug...]'); process.exit(2); }
const root = path.resolve(import.meta.dirname, '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ht-build-'));
const port = 4500 + Math.floor(Math.random() * 400);
const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' };
const run = (cmd) => { console.log(`\n$ ${cmd}`); execSync(cmd, { cwd: root, stdio: 'inherit', env }); };

let server;
try {
  const dirs = slugs.map((s) => `src/tools/${s}`).filter((d) => fs.existsSync(path.join(root, d)));
  run(`npx vitest run --passWithNoTests ${dirs.join(' ')}`);
  run(`npx eslint ${dirs.join(' ')}`);
  run(`npx astro build --outDir ${out}`);
  server = spawn('node', ['scripts/serve.mjs', out, String(port)], { cwd: root, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 600));
  process.env.BASE_URL = `http://localhost:${port}`;
  process.env.SLUGS = slugs.join(',');
  Object.assign(env, { BASE_URL: process.env.BASE_URL, SLUGS: process.env.SLUGS });
  run('npx playwright test e2e/smoke.spec.ts e2e/privacy.spec.ts --reporter=line');
} finally {
  server?.kill();
  fs.rmSync(out, { recursive: true, force: true });
}
