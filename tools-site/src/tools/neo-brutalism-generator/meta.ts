import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'neo-brutalism-generator',
  name: 'Neo-Brutalism Generator',
  description: 'Thick borders, hard offset shadows and flat bright fills for cards and buttons, with copyable CSS.',
  category: 'design',
  keywords: ['neo brutalism', 'neubrutalism', 'brutalist', 'css', 'box-shadow', 'border', 'button', 'card'],
  aliases: ['neubrutalism generator', 'brutalist css', 'neo-brutalist'],
  icon: 'square-stack',
  related: ['css-button-generator', 'css-shadow', 'neumorphism-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Neo-brutalism keeps everything flat and blunt: a solid fill, a thick solid border and a <code>box-shadow</code> with zero blur, so the shadow reads as a second offset shape.</p>
<ul>
<li>Shadow: <code>X Y 0 0 colour</code>. Negative offsets move it up or left.</li>
<li>Text is black or white, whichever has the higher WCAG contrast against the fill.</li>
<li>For buttons, <code>:active</code> moves the button by the shadow offset and removes the shadow, so it looks pushed in. A visible <code>:focus-visible</code> outline is included.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Border width': '5' }, expect: 'border: 5px solid #000000' };
