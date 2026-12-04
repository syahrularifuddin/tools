import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'noise-texture-generator',
  name: 'Noise Texture Generator',
  description: 'Film grain and noise textures over a colour or gradient, repeatable by seed. PNG, JPEG or WebP.',
  category: 'images',
  keywords: ['noise', 'grain', 'texture', 'film grain', 'png', 'overlay', 'background'],
  aliases: ['grain texture', 'noise image', 'tekstur'],
  icon: 'sparkles',
  engine: 'background-generator',
  props: { start: 'noise' },
  related: ['background-generator', 'css-noise-generator', 'pattern-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each block of pixels (the grain size) is lightened or darkened by a random amount, up to ±64 of 255 levels at 100 %. Greyscale grain moves red, green and blue together; colour grain moves them separately.</p>
<p>The random numbers come from a small seeded generator (mulberry32), so the same seed and settings always give the same texture. Use "New grain" for a different one. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Grain amount': '60' }, expect: ['noise-512x512.png', '512 × 512 px', 'kB'] };
