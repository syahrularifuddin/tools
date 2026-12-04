import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'gradient-generator',
  name: 'CSS Gradient Generator',
  description: 'Build linear, radial and conic CSS gradients with any number of colour stops and copy the CSS.',
  category: 'design',
  keywords: ['gradient', 'css', 'linear-gradient', 'radial-gradient', 'conic-gradient', 'background', 'color', 'colour'],
  aliases: ['gradien', 'css gradient', 'background gradient'],
  icon: 'blend',
  related: ['mesh-gradient-generator', 'color-tools', 'palette-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A CSS gradient is an image the browser draws between colour stops. Each stop is a colour and a position from 0% to 100% along the gradient line; stops are sorted by position before the CSS is written.</p>
<ul>
<li><strong>Linear</strong>: <code>linear-gradient(135deg, …)</code>. 0deg runs bottom to top, 90deg left to right.</li>
<li><strong>Radial</strong>: <code>radial-gradient(circle at 50% 50%, …)</code> spreads out from a centre point.</li>
<li><strong>Conic</strong>: <code>conic-gradient(from 0deg at 50% 50%, …)</code> sweeps around the centre like a colour wheel.</li>
</ul>
<p>The copied CSS starts with a solid <code>background</code> in the first stop's colour, a fallback for browsers that can't draw gradients.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Angle: '45' }, expect: 'linear-gradient(45deg, #ff5f6d 0%, #ffc371 100%)' };
