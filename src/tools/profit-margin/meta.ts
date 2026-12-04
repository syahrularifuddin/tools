import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'profit-margin',
  name: 'Profit Margin Calculator',
  description: 'Profit, margin and markup from cost and price, or the price that hits a target margin.',
  category: 'business',
  keywords: ['profit margin', 'gross margin', 'markup', 'selling price', 'cost', 'pricing'],
  aliases: ['margin calculator', 'hitung margin', 'margin keuntungan', 'laba kotor'],
  icon: 'badge-percent',
  related: ['markup-calculator', 'break-even-calculator', 'discount-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>profit = price − cost</code>, <code>margin = profit ÷ price</code>, <code>markup = profit ÷ cost</code>.</p>
<p>Price for a target margin: <code>price = cost ÷ (1 − margin)</code>. A 40% margin on a cost of 60 needs a price of 100, not 84 (that would be a 40% markup).</p>
<p>The price is rounded to the currency's smallest unit (half away from zero) and the percentages are worked out from the rounded price. With a price or cost of zero the ratio is undefined and shows as n/a.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Cost: '600000' },
  expect: ['40%', '66.67%'],
};
