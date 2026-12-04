import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'hue-shift',
  name: 'Hue Shift',
  description: 'Rotate every colour in a photo around the colour wheel: turn blue skies purple or green leaves gold.',
  category: 'images',
  keywords: ['hue', 'shift', 'rotate', 'colour wheel', 'recolour', 'color'],
  aliases: ['geser hue', 'ubah warna foto', 'hue rotate'],
  icon: 'rainbow',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'hue' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each pixel is multiplied by the hue-rotation matrix that CSS <code>hue-rotate()</code> uses. It turns colours around the wheel by the chosen angle while keeping their brightness roughly the same; greys, black and white are unaffected. ±180° gives the complementary colours.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-hue.png', '96 × 64'] };
