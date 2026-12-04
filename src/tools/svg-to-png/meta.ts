import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'svg-to-png',
  name: 'SVG to PNG',
  description: 'Turn an SVG into a sharp PNG at 1× to 4× or any width, with a transparent or coloured background.',
  category: 'images',
  keywords: ['svg', 'png', 'convert', 'rasterize', 'export', 'icon'],
  aliases: ['svg ke png', 'convert svg', 'svg to image'],
  icon: 'image-down',
  engine: 'svg-tools',
  props: { mode: 'png' },
  related: ['svg-tools', 'svg-optimizer', 'svg-inspector'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The SVG gets explicit pixel <code>width</code> and <code>height</code> for the size you pick (and a <code>viewBox</code> if it had none, so it scales instead of being cropped). Your browser then draws it on a canvas at that size, so curves and text stay sharp at every scale, and the canvas is saved as PNG.</p>
<p>The SVG is drawn as an image: scripts don't run and external files aren't loaded, so anything it pulls from elsewhere (web fonts, linked pictures) won't appear. Sizes are capped at 16,384 px per side and 50 megapixels.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'SVG file': 'sample.svg' },
  expect: ['240 × 160 px', 'sample.png'],
};
