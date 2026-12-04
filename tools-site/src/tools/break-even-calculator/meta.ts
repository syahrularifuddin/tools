import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'break-even-calculator',
  name: 'Break-Even Calculator',
  description: 'Units and revenue needed to cover fixed costs, with an optional target profit and a chart.',
  category: 'business',
  keywords: ['break even', 'break-even point', 'bep', 'contribution margin', 'fixed costs', 'variable costs'],
  aliases: ['titik impas', 'hitung bep', 'break even point'],
  icon: 'scale',
  related: ['profit-margin', 'markup-calculator', 'roi-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>contribution per unit = price − variable cost</code>. <code>break-even units = (fixed costs + target profit) ÷ contribution</code>, rounded up to a whole unit. <code>break-even revenue = units × price</code>.</p>
<p>Assumptions: one product (or an average unit), a constant price and variable cost, and fixed costs for the same period as the sales. If the price is not above the variable cost, every sale loses money and there is no break-even point.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Fixed costs': '12000000' },
  expect: ['600', '30,000,000'],
};
