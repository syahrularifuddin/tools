import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'compound-interest',
  name: 'Compound Interest Calculator',
  description: 'See how savings grow with compounding and regular contributions, year by year.',
  category: 'finance',
  keywords: ['interest', 'savings', 'investment', 'growth', 'compound', 'deposit', 'future value'],
  aliases: ['bunga majemuk', 'compound calculator'],
  icon: 'trending-up',
  featured: true,
  related: ['simple-interest', 'sip-calculator', 'cagr-calculator', 'inflation-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The balance is simulated one contribution period at a time. With an annual rate <code>r</code> compounded <code>n</code> times a year, the growth per contribution period (<code>m</code> per year) is <code>(1 + r/n)^(n/m) − 1</code>; for continuous compounding it is <code>e^(r/m) − 1</code>.</p>
<p>Each period the balance earns that growth, and the contribution is added at the start or end of the period as you choose. With no contributions this reduces to the textbook <code>A = P(1 + r/n)^(nt)</code>.</p>
<p>Assumptions: a fixed rate for the whole term, no taxes or fees, and contributions of the same size every period. Amounts are rounded only for display.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Initial deposit': '10000', 'Annual interest rate': '5', Years: '10', Contribution: '0' },
  expect: '16,470',
};
