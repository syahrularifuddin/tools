import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'svg-tools',
  name: 'SVG Viewer and Tools',
  description: 'View an SVG with zoom and backgrounds, read its source, inspect it, optimise it or save it as PNG.',
  category: 'images',
  keywords: ['svg', 'viewer', 'vector', 'preview', 'source', 'zoom'],
  aliases: ['svg viewer', 'open svg', 'lihat svg'],
  icon: 'file-code-2',
  related: ['svg-optimizer', 'svg-inspector', 'svg-to-png'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file is read as text in this tab. The preview shows it as an image (the same way an <code>&lt;img&gt;</code> tag does), so scripts inside it never run and external files it points to are not loaded.</p>
<p>The size comes from the <code>width</code> and <code>height</code> attributes (converted to CSS pixels: 1 in = 96 px, 1 cm ≈ 37.8 px, 1 pt = 4/3 px). Without them the <code>viewBox</code> is used, and without either, browsers fall back to 300 × 150.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'SVG file': 'sample.svg' },
  expect: ['120 × 80 px', 'sample.svg'],
};
