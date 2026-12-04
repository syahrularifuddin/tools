import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'photo-to-sketch',
  name: 'Photo to Pencil Sketch',
  description: 'Turn a photo into a pencil drawing, with control over how soft the lines are.',
  category: 'images',
  keywords: ['sketch', 'pencil', 'drawing', 'line art', 'cartoon', 'photo to drawing'],
  aliases: ['foto jadi sketsa', 'sketsa pensil', 'pencil sketch'],
  icon: 'pencil',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'sketch' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The classic "colour dodge" sketch: the photo is turned grey, a blurred negative is made from it, and the two are combined with <code>grey × 255 / (255 − blurred negative)</code>. Flat areas cancel out to white paper; only edges stay dark, like pencil strokes. A larger softness gives thicker, smudgier lines.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-sketch.png', '96 × 64'] };
