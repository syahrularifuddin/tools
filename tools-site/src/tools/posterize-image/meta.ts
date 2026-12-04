import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'posterize-image',
  name: 'Posterize Image',
  description: 'Reduce a photo to a few flat tones per channel for a screen-print, poster look.',
  category: 'images',
  keywords: ['posterize', 'posterise', 'levels', 'flat', 'poster', 'pop art', 'reduce colours'],
  aliases: ['efek poster', 'posterisasi', 'posterise'],
  icon: 'layers',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'posterize' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each channel is rounded to the nearest of <code>n</code> evenly spaced levels between 0 and 255 (<code>step = 255 / (n − 1)</code>), so 4 levels allow 4 × 4 × 4 = 64 colours. Smooth gradients turn into visible bands.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-posterize.png', '96 × 64'] };
