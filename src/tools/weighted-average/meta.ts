import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'weighted-average',
  name: 'Weighted Average Calculator',
  description: 'Weighted mean of values and weights, such as grades with percentage weights.',
  category: 'math',
  keywords: ['weighted average', 'weighted mean', 'grade', 'gpa', 'weights', 'score'],
  aliases: ['rata-rata tertimbang', 'nilai akhir', 'grade calculator'],
  icon: 'chart-column',
  related: ['average-calculator', 'statistics-calculator', 'percentage-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Weighted average = <code>Σ(value × weight) ÷ Σ weight</code>. Each row's contribution is <code>value × weight ÷ Σ weight</code>, and the contributions add up to the average.</p>
<p>Weights can be any non-negative numbers (credits, counts, percentages). When "Weights are percentages" is on, the tool also shows how far the weights are from 100%. If they total less than 100%, the average is taken over the weight entered so far, which is the usual "current grade" figure.</p>
<p>Empty rows are ignored.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Value 1': '100' }, expect: '82' };
