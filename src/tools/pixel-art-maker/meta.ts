import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pixel-art-maker',
  name: 'Pixel Art Maker',
  description: 'Turn a picture into chunky pixel art: choose the pixel size and how many colour levels to keep.',
  category: 'images',
  keywords: ['pixel art', '8-bit', 'retro', 'pixelate', 'sprite', 'mosaic'],
  aliases: ['seni piksel', 'gambar 8 bit', 'pixel art'],
  icon: 'grid-3x3',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'pixelart' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is cut into square blocks of the chosen pixel size, and each block becomes its average colour. Then each channel is rounded to a few levels (posterized), which gives the limited palette of old consoles: 6 levels allow 216 colours, 2 levels only 8.</p><p>The output keeps the original size; each "pixel" is a block of real pixels, so it stays crisp when shown at that size.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-pixelart.png', '96 × 64'] };
