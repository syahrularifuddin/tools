import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'conversion-rate',
  name: 'Conversion Rate Calculator',
  description: 'Conversion rate from conversions and visitors, or the visitors needed for a goal at a given rate.',
  category: 'business',
  keywords: ['conversion rate', 'cvr', 'conversions', 'visitors', 'funnel', 'ecommerce'],
  aliases: ['tingkat konversi', 'rasio konversi', 'hitung konversi'],
  icon: 'funnel',
  engine: 'roas-calculator',
  props: { metric: 'conversion' },
  related: ['roas-calculator', 'cpc-calculator', 'cpm-calculator', 'ctr-calculator', 'conversion-rate'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>conversion rate = conversions ÷ visitors × 100%</code>. Visitors needed for a goal: <code>conversions ÷ rate</code>.</p>
<p>Switch "Work out" to solve for any one of the three values from the other two. A zero divisor has no answer, so the tool asks for a value above zero instead of showing infinity.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Conversions': '96' },
  expect: '3%',
};
