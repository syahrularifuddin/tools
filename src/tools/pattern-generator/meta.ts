import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pattern-generator',
  name: 'Pattern Generator',
  description: 'Seamless dot, grid, stripe, check and zigzag patterns as PNG images at the size you need.',
  category: 'images',
  keywords: ['pattern', 'dots', 'stripes', 'grid', 'checkerboard', 'zigzag', 'seamless', 'png'],
  aliases: ['polka dot background', 'motif generator', 'pola'],
  icon: 'grid-3x3',
  engine: 'background-generator',
  props: { start: 'pattern' },
  related: ['background-generator', 'css-pattern-generator', 'noise-texture-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>One tile of the pattern is drawn on a small canvas so that its edges line up, then repeated across the whole image with the opacity you choose. Cell size sets how often it repeats; weight sets how much of each cell the marks cover.</p>
<p>The fill underneath can be a solid colour or a gradient, and grain can be added on top. The image is saved as PNG, JPEG or WebP from this page.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Pattern: 'checks' }, expect: ['pattern-1920x1080.png', 'kB'] };
