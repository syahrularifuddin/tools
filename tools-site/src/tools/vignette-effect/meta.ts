import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'vignette-effect',
  name: 'Vignette Effect',
  description: 'Darken the corners of a photo to draw the eye to the centre, with adjustable darkness and size.',
  category: 'images',
  keywords: ['vignette', 'corners', 'dark edges', 'frame', 'photo', 'lens'],
  aliases: ['efek vinyet', 'sudut gelap', 'vignette'],
  icon: 'focus',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'vignette' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each pixel's distance from the centre is measured as a fraction of the half-diagonal. Inside the clear centre nothing changes; beyond it the pixel is darkened with a smooth S-curve (<code>3t² − 2t³</code>) up to the chosen darkness at the corners.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-vignette.png', '96 × 64'] };
