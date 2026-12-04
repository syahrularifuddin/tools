import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'mesh-gradient-generator',
  name: 'Mesh Gradient Generator',
  description: 'Soft multi-colour mesh backgrounds from layered radial gradients, with points you place and pure CSS out.',
  category: 'design',
  keywords: ['mesh gradient', 'gradient', 'css', 'background', 'radial-gradient', 'blur', 'aurora'],
  aliases: ['gradient mesh', 'mesh background', 'aurora gradient'],
  icon: 'waves',
  related: ['gradient-generator', 'glassmorphism-generator', 'css-noise-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>CSS has no real mesh gradient, but stacking radial gradients gets close. Each point becomes <code>radial-gradient(at X% Y%, colour 0px, transparent Size%)</code>: full colour at its centre, fading to transparent at the given size. The layers are listed in <code>background-image</code> (the first is drawn on top) over a solid <code>background-color</code>.</p>
<p>Translucent point colours blend more softly. "Shuffle positions" moves every point to a random spot; colours and sizes stay.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Base colour': '#112233' }, expect: 'background-color: #112233;' };
