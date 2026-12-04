import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'duotone-generator',
  name: 'Duotone Generator',
  description: 'Map a photo onto two colours, shadows to highlights, for posters, covers and social images.',
  category: 'images',
  keywords: ['duotone', 'two tone', 'gradient map', 'colour', 'poster', 'spotify'],
  aliases: ['efek duotone', 'dua warna', 'gradient map'],
  icon: 'blend',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'duotone', blurb: 'Pick a shadow and a highlight colour.' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each pixel's luminance <code>L = 0.2126 R + 0.7152 G + 0.0722 B</code> picks a point on a straight line between the two colours: <code>out = dark + (light − dark) × L / 255</code>. Black becomes the shadow colour, white the highlight colour.</p><p>Dark, saturated shadows with a light highlight give the strongest poster look.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-duotone.png', '96 × 64'] };
