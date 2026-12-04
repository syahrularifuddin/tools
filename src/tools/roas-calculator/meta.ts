import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'roas-calculator',
  name: 'ROAS Calculator',
  description: 'Return on ad spend from revenue and spend, or the spend a target ROAS allows; break-even ROAS from margin.',
  category: 'business',
  keywords: ['roas', 'return on ad spend', 'ads', 'advertising', 'marketing', 'break-even roas'],
  aliases: ['hitung roas', 'return on ad spend calculator', 'iklan'],
  icon: 'target',
  related: ['cpc-calculator', 'cpm-calculator', 'ctr-calculator', 'conversion-rate', 'roi-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>ROAS = revenue from ads ÷ ad spend</code>. A ROAS of 5× means every 1 spent brought back 5 in revenue. Switch "Work out" to find the spend or revenue that fits a target ROAS.</p>
<p>ROAS counts revenue, not profit. With a profit margin, <code>break-even ROAS = 1 ÷ margin</code> (a 40% margin needs 2.5× just to cover the ads) and <code>profit = revenue × margin − ad spend</code>.</p>
<p>Ad spend of zero has no ROAS: the tool says so instead of showing infinity.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Revenue from ads': '30000000' },
  expect: '6×',
};
