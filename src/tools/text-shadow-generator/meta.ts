import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'text-shadow-generator',
  name: 'CSS Text Shadow Generator',
  description: 'Stack text shadows for glows, outlines and retro 3D type, preview them on your own text and copy the CSS.',
  category: 'design',
  keywords: ['text-shadow', 'shadow', 'css', 'glow', 'text effect', 'typography'],
  aliases: ['text shadow css', 'bayangan teks', 'glow text css'],
  icon: 'type',
  related: ['css-shadow', 'gradient-generator', 'type-scale'],
  engine: 'css-shadow',
  props: { kind: 'text' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each layer is written as <code>x y blur colour</code>. X and Y move the shadow away from the letters, blur softens it (0 gives a hard copy), and layers are separated by commas with the first drawn on top.</p>
<p>Tricks: a hard offset in a second colour gives a retro look; several layers of 0 offset and growing blur make a glow; four 1 px offsets (up, down, left, right) make an outline. Check that the text stays readable against its background.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Blur: '9' }, expect: '2px 2px 9px #94a3b8' };
