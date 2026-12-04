import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'cpc-calculator',
  name: 'CPC Calculator',
  description: 'Cost per click from ad spend and clicks, or the clicks a budget buys at a given CPC.',
  category: 'business',
  keywords: ['cpc', 'cost per click', 'ppc', 'ads', 'google ads', 'budget'],
  aliases: ['biaya per klik', 'hitung cpc'],
  icon: 'mouse-pointer-click',
  engine: 'roas-calculator',
  props: { metric: 'cpc' },
  related: ['roas-calculator', 'cpc-calculator', 'cpm-calculator', 'ctr-calculator', 'conversion-rate'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>CPC = ad spend ÷ clicks</code>. Clicks a budget buys: <code>clicks = budget ÷ CPC</code>.</p>
<p>Switch "Work out" to solve for any one of the three values from the other two. A zero divisor has no answer, so the tool asks for a value above zero instead of showing infinity.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Clicks': '800' },
  expect: '2,500',
};
