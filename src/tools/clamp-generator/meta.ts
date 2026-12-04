import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'clamp-generator',
  name: 'CSS clamp() Generator',
  description: 'Fluid CSS sizes: a clamp() that grows from a min to a max size between two viewport widths.',
  category: 'design',
  keywords: ['clamp', 'css', 'fluid', 'responsive', 'font size', 'vw', 'rem', 'typography', 'spacing'],
  aliases: ['clamp calculator', 'fluid type generator', 'fluid spacing', 'css clamp'],
  icon: 'move-horizontal',
  related: ['responsive-font-calculator', 'type-scale', 'viewport-units', 'px-rem-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The preferred value is a straight line through two points: the min size at the min viewport width and the max size at the max viewport width.</p>
<ul>
<li><code>slope = (max size − min size) ÷ (max viewport − min viewport)</code></li>
<li><code>intercept = min size − slope × min viewport</code></li>
<li><code>clamp(min size, intercept + slope × 100vw, max size)</code></li>
</ul>
<p>One <code>vw</code> is 1% of the viewport width, so the slope is multiplied by 100. In rem output every length is divided by the root font size, so the result still scales when someone changes their browser's default text size. Values are rounded to 4 decimals.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Min size': '16', 'Max size': '32', 'Min viewport': '320', 'Max viewport': '1280' },
  expect: 'clamp(1rem, 0.6667rem + 1.6667vw, 2rem)',
};
