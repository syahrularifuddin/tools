import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'gamma-correction',
  name: 'Gamma Correction',
  description: 'Brighten or darken a photo\'s midtones with a gamma curve while black and white stay put.',
  category: 'images',
  keywords: ['gamma', 'midtones', 'brightness', 'curve', 'exposure', 'correction'],
  aliases: ['koreksi gamma', 'terangkan foto', 'gamma'],
  icon: 'sun',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'gamma' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each channel goes through <code>out = 255 × (v / 255)^(1 / γ)</code>. With γ above 1 the midtones get lighter, below 1 darker; 0 and 255 never move, so unlike plain brightness nothing is clipped.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-gamma.png', '96 × 64'] };
