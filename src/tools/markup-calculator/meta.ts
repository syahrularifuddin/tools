import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'markup-calculator',
  name: 'Markup Calculator',
  description: 'Selling price from cost plus a markup percentage, with the profit and the margin it gives.',
  category: 'business',
  keywords: ['markup', 'mark-up', 'selling price', 'cost plus', 'margin', 'pricing'],
  aliases: ['hitung markup', 'harga jual', 'cost plus pricing'],
  icon: 'tag',
  engine: 'profit-margin',
  props: { mode: 'markup' },
  related: ['profit-margin', 'break-even-calculator', 'discount-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>price = cost × (1 + markup)</code>, <code>profit = price − cost</code>, <code>margin = profit ÷ price = markup ÷ (1 + markup)</code>.</p>
<p>Markup is measured on cost, margin on price, so a 50% markup is a 33.3% margin. Switch to "Selling price" or "Target margin" to work the other way. Prices are rounded to the currency's smallest unit.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Markup: '60' },
  expect: ['1,040,000', '37.5%'],
};
