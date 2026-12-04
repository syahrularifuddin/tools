import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'neumorphism-generator',
  name: 'Neumorphism Generator',
  description: 'Soft UI shadows from one base colour: flat, concave, convex or pressed, with copyable CSS.',
  category: 'design',
  keywords: ['neumorphism', 'soft ui', 'box-shadow', 'css', 'shadow', 'inset', 'neumorphic'],
  aliases: ['neumorphic generator', 'soft ui generator', 'neumorphism css'],
  icon: 'square-round-corner',
  related: ['css-shadow', 'glassmorphism-generator', 'neo-brutalism-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Neumorphism makes an element look pressed out of (or into) a surface of the same colour. Two shadows do the work: a darker one on the side away from the light and a lighter one on the side facing it.</p>
<ul>
<li>Shadow and highlight are the base colour mixed towards black and towards white by the intensity percentage.</li>
<li>The shadows sit at plus and minus the distance on both axes, with the blur you set; Pressed adds <code>inset</code> to both.</li>
<li>Concave and convex add a gentle 7% gradient across the face, darker or lighter on the lit side.</li>
</ul>
<p>Soft UI has low contrast by nature, so keep text and focus outlines on these surfaces clearly readable.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Distance: '10' }, expect: 'box-shadow: 10px 10px 36px #bec3c9, -10px -10px 36px #e5e9ef' };
