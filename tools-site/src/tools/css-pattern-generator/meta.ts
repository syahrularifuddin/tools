import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'css-pattern-generator',
  name: 'CSS Pattern Generator',
  description: 'Stripes, dots, grids, checkerboards and zigzags made from CSS gradients alone, with copyable code.',
  category: 'design',
  keywords: ['css', 'pattern', 'background', 'stripes', 'polka dots', 'checkerboard', 'grid', 'zigzag', 'gradient'],
  aliases: ['background pattern generator', 'pola css', 'css background pattern'],
  icon: 'grid-3x3',
  related: ['css-noise-generator', 'gradient-generator', 'css-blob-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every pattern is a CSS gradient, so there is no image file to load and it scales sharply at any zoom level.</p>
<ul>
<li>Stripes use <code>repeating-linear-gradient</code> with hard colour stops: the pattern colour fills the share of each repeat set by Weight.</li>
<li>Dots are a <code>radial-gradient</code> tile and grid lines are two <code>linear-gradient</code> layers, repeated with <code>background-size</code>.</li>
<li>The checkerboard is one <code>conic-gradient</code> with four quarter stops; the zigzag layers four 25% triangles offset by half a tile.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Size: '30' }, expect: 'repeating-linear-gradient(45deg, #1d5cf0 0 15px, #f3f6fe 15px 30px)' };
