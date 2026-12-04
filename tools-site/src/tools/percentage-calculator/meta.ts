import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'percentage-calculator',
  name: 'Percentage Calculator',
  description: 'X% of Y, X as a percent of Y, percentage change and percentage difference, with the formula.',
  category: 'math',
  keywords: ['percent', 'percentage', 'percent of', 'what percent', 'percent change', 'percent difference'],
  aliases: ['persen', 'kalkulator persen', 'hitung persen'],
  icon: 'percent',
  related: ['percentage-change', 'discount-calculator', 'ratio-calculator', 'proportion-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<ul>
<li><strong>X% of Y</strong> = <code>X ÷ 100 × Y</code>.</li>
<li><strong>X is what % of Y</strong> = <code>X ÷ Y × 100</code>.</li>
<li><strong>% change</strong> from X to Y = <code>(Y − X) ÷ |X| × 100</code>. Positive is an increase. Undefined when X is 0.</li>
<li><strong>% difference</strong> = <code>|X − Y| ÷ ((X + Y) ÷ 2) × 100</code>. It compares two values with no "before" and "after", so swapping them gives the same answer.</li>
</ul>
<p>Results are rounded to 15 significant digits, so <code>10% of 0.3</code> shows 0.03, not 0.030000000000000002.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Percent: '12.5', 'Of value': '80' }, expect: '12.5 ÷ 100 × 80 = 10' };
