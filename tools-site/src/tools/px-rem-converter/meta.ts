import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'px-rem-converter',
  name: 'PX to REM Converter',
  description: 'Convert px to rem, em, pt and percent for any root font size, with a copyable size scale.',
  category: 'design',
  keywords: ['px', 'rem', 'em', 'pt', 'css', 'font size', 'pixels', 'root font size', 'typography'],
  aliases: ['px to rem', 'rem to px', 'px to em', 'pixel to rem'],
  icon: 'type',
  related: ['viewport-units', 'grid-8px', 'golden-ratio'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>In CSS, <code>rem</code> is a multiple of the root (html) font size and <code>em</code> of the parent element's font size. Browsers default the root to 16 px, so <code>rem = px ÷ 16</code> and 24 px = 1.5 rem.</p>
<ul>
<li><code>px = rem × root</code>, <code>px = em × parent</code></li>
<li>CSS fixes 1 in = 96 px = 72 pt, so <code>pt = px × 0.75</code></li>
<li>Percent of root: <code>% = px ÷ root × 100</code> (62.5% of 16 px is 10 px)</li>
</ul>
<p>Copied CSS values are rounded to 4 decimals.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Root font size': '20', Pixels: '50' }, expect: '2.5rem' };
