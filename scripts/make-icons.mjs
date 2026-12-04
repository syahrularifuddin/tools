// One-off: render the SVG mark to PNG app icons with the system Chrome. Run: node scripts/make-icons.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const svg = fs.readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage();
for (const [name, size, pad, bg] of [['icon-192', 192, 0, 'transparent'], ['icon-512', 512, 0, 'transparent'], ['icon-maskable-512', 512, 0.2, '#1d5cf0']]) {
  await p.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * (1 - pad * 2));
  await p.setContent(`<body style="margin:0;background:${bg};display:grid;place-items:center;height:${size}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</body>`);
  await p.screenshot({ path: `public/icons/${name}.png`, omitBackground: bg === 'transparent' });
}
await b.close();
