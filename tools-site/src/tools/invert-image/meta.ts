import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'invert-image',
  name: 'Invert Image Colours',
  description: 'Make a photo negative: every colour becomes its opposite. Transparency is kept.',
  category: 'images',
  keywords: ['invert', 'negative', 'inverse', 'colours', 'colors', 'opposite'],
  aliases: ['negatif foto', 'balik warna', 'invert colors'],
  icon: 'flip-horizontal-2',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'invert' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each colour channel is replaced by <code>255 − value</code>: black becomes white, red becomes cyan, and inverting twice gives back the original exactly. Alpha (transparency) is not touched.</p><p>At 50 % strength every channel lands on mid-grey, so use the slider near the ends for a softened negative.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-invert.png', '96 × 64'] };
