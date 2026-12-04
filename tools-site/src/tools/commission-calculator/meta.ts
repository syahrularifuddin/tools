import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'commission-calculator',
  name: 'Commission Calculator',
  description: 'Sales commission at a flat rate or in tiers (per slice or whole sale), with base pay and a breakdown.',
  category: 'business',
  keywords: ['commission', 'sales commission', 'tiered commission', 'bonus', 'incentive', 'sales rep'],
  aliases: ['komisi', 'hitung komisi', 'komisi penjualan', 'insentif'],
  icon: 'hand-coins',
  related: ['profit-margin', 'salary-converter', 'revenue-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>Flat:</strong> <code>commission = sales × rate</code>.</p>
<p><strong>Tiered, each slice:</strong> sales are cut at the tier limits and each slice earns its tier's rate, like tax brackets. With tiers of 2% up to 10,000,000, 3% up to 25,000,000 and 5% above, sales of 30,000,000 earn <code>200,000 + 450,000 + 250,000 = 900,000</code>.</p>
<p><strong>Tiered, whole sale:</strong> everything earns the rate of the tier the total reaches (5% of 30,000,000 = 1,500,000). A limit includes its own amount: sales of exactly 10,000,000 stay in the 2% tier.</p>
<p>Amounts are worked in the currency's smallest unit; each tier line is rounded half away from zero and the commission is the sum of the lines.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Sales amount': '30000000' },
  expect: ['900,000', '250,000'],
};
