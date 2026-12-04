import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'glassmorphism-generator',
  name: 'Glassmorphism Generator',
  description: 'Frosted-glass cards with backdrop blur, saturation, tint and border, previewed over colour and copied as CSS.',
  category: 'design',
  keywords: ['glassmorphism', 'glass', 'frosted glass', 'backdrop-filter', 'blur', 'css'],
  aliases: ['glass effect css', 'efek kaca', 'frosted glass css'],
  icon: 'sparkles',
  related: ['neumorphism-generator', 'mesh-gradient-generator', 'css-shadow'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The glass look is a translucent fill plus <code>backdrop-filter</code>, which blurs (and here also saturates) whatever is behind the element. A faint border in the same tint catches the light at the edge, and a soft shadow lifts the card.</p>
<ul>
<li><code>background</code>: the glass colour at the chosen fill opacity.</li>
<li><code>backdrop-filter: blur(…) saturate(…)</code>, repeated with the <code>-webkit-</code> prefix for older Safari.</li>
</ul>
<p>The effect only shows over something colourful or detailed. Check text contrast against the busiest part of your real background; the preview text colour is only for this page.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Blur: '20' }, expect: 'backdrop-filter: blur(20px) saturate(160%);' };
