import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'cpm-calculator',
  name: 'CPM Calculator',
  description: 'Cost per thousand impressions from spend and impressions, or the budget or reach for a given CPM.',
  category: 'business',
  keywords: ['cpm', 'cost per mille', 'cost per thousand', 'impressions', 'ads', 'reach'],
  aliases: ['biaya per seribu tayangan', 'hitung cpm'],
  icon: 'eye',
  engine: 'roas-calculator',
  props: { metric: 'cpm' },
  related: ['roas-calculator', 'cpc-calculator', 'cpm-calculator', 'ctr-calculator', 'conversion-rate'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>CPM = ad spend ÷ impressions × 1,000</code>. Budget for a reach: <code>spend = CPM × impressions ÷ 1,000</code>. Impressions a budget buys: <code>spend × 1,000 ÷ CPM</code>.</p>
<p>Switch "Work out" to solve for any one of the three values from the other two. A zero divisor has no answer, so the tool asks for a value above zero instead of showing infinity.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Impressions': '600000' },
  expect: '5,000',
};
