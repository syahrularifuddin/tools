import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'solarize-image',
  name: 'Solarize Image',
  description: 'The darkroom solarization effect: tones brighter than a threshold are inverted.',
  category: 'images',
  keywords: ['solarize', 'solarise', 'sabattier', 'darkroom', 'psychedelic', 'effect'],
  aliases: ['efek solarisasi', 'solarize', 'sabattier'],
  icon: 'sun-moon',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'solarize' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each channel brighter than the threshold is replaced by <code>255 − value</code>; darker values stay. Highlights flip to dark while shadows stay, which gives the partly-negative look photographers got by exposing a print to light mid-development.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-solarize.png', '96 × 64'] };
