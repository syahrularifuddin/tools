import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'svg-optimizer',
  name: 'SVG Optimizer',
  description: 'Shrink SVG files: drop comments, metadata, editor data and extra decimals. Scripts are removed too.',
  category: 'images',
  keywords: ['svg', 'optimize', 'optimise', 'minify', 'compress', 'clean', 'inkscape'],
  aliases: ['svg minifier', 'svg compressor', 'kompres svg'],
  icon: 'file-code-2',
  engine: 'svg-tools',
  props: { mode: 'optimize' },
  related: ['svg-tools', 'svg-inspector', 'svg-to-png'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The SVG is parsed into a tree of elements, cleaned, and written back out. Rules applied:</p>
<ul>
<li>Comments, the XML declaration, DOCTYPE, <code>&lt;metadata&gt;</code>, <code>&lt;desc&gt;</code> and (unless you keep it) <code>&lt;title&gt;</code> are removed.</li>
<li>Editor data is removed by prefix: <code>inkscape:</code>, <code>sodipodi:</code>, <code>sketch:</code>, <code>serif:</code> elements, attributes and namespace declarations.</li>
<li>Whitespace between tags is removed (kept inside <code>&lt;text&gt;</code> and <code>&lt;style&gt;</code>), empty <code>&lt;g&gt;</code> and <code>&lt;defs&gt;</code> are dropped, and an unused <code>xmlns:xlink</code> goes.</li>
<li>Numbers in geometry attributes (<code>d</code>, <code>points</code>, <code>transform</code>, <code>x</code>, <code>width</code>…) are rounded to the decimals you choose. At 2 decimals the change is invisible for icons and most illustrations; use more for very small viewBoxes.</li>
<li><code>&lt;script&gt;</code> elements, <code>on…</code> event handlers and <code>javascript:</code> links are removed, so the result is safer to share.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'SVG file': 'sample.svg' },
  expect: ['sample.min.svg', '% smaller'],
};
