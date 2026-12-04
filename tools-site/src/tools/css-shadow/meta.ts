import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'css-shadow',
  name: 'CSS Box Shadow Generator',
  description: 'Layer box shadows with offset, blur, spread, colour and inset, preview them live and copy the CSS.',
  category: 'design',
  keywords: ['box-shadow', 'shadow', 'css', 'elevation', 'drop shadow', 'inset'],
  aliases: ['box shadow generator', 'bayangan css', 'css shadow generator'],
  icon: 'square-dashed',
  related: ['text-shadow-generator', 'neumorphism-generator', 'border-radius'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each layer is written as <code>[inset] x y blur spread colour</code>. X and Y move the shadow (negative values go left and up), blur softens its edge, spread grows or shrinks it before blurring, and <code>inset</code> draws it inside the box.</p>
<p>Layers are separated by commas and the first one is drawn on top. Soft, realistic elevation usually combines a small tight shadow with a larger, fainter one with negative spread. Use a translucent colour such as <code>rgb(0 0 0 / 0.15)</code> so the shadow tints whatever is underneath.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Blur: '30' }, expect: '0 1px 30px 0 rgba(16, 24, 40, 0.08)' };
