import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'type-scale',
  name: 'Type Scale Generator',
  description: 'Modular type scale from a base size and ratio, with a specimen, rem values and fluid clamp() steps.',
  category: 'design',
  keywords: ['type scale', 'modular scale', 'typography', 'font size', 'ratio', 'clamp', 'fluid', 'css variables'],
  aliases: ['typographic scale', 'modular scale generator', 'font scale', 'skala tipografi'],
  icon: 'heading',
  related: ['clamp-generator', 'responsive-font-calculator', 'golden-ratio', 'spacing-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each step multiplies the one below by the ratio: <code>size(n) = base × ratio<sup>n</sup></code>. Step 0 is the base (body text), positive steps are headings and negative steps are small print. The ratios are musical intervals, from the minor second (16:15) to the golden ratio (1.618).</p>
<p>In fluid mode a second, usually smaller, scale is used on narrow screens. Each step becomes a <code>clamp()</code> that grows in a straight line from its small-screen size at the min viewport to its large-screen size at the max viewport: <code>slope = (large − small) ÷ (max viewport − min viewport)</code>, <code>intercept = small − slope × min viewport</code>.</p>
<p>rem values divide by the root font size and are rounded to 4 decimals.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Base size': '16', 'Scale ratio': 'perfect-fourth' },
  expect: '1.3333rem',
};
