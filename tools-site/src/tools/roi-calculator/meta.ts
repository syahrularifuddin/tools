import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'roi-calculator',
  name: 'ROI Calculator',
  description: 'Return on investment from what you put in and got back, annualised over the holding period.',
  category: 'finance',
  keywords: ['roi', 'return on investment', 'profit', 'gain', 'annualized return', 'yield'],
  aliases: ['return on investment', 'imbal hasil', 'keuntungan investasi'],
  icon: 'badge-percent',
  featured: false,
  related: ['cagr-calculator', 'compound-interest', 'inflation-calculator', 'rule-of-72'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Return on investment compares the gain with the amount invested: <code>ROI = (returned − invested) / invested</code>. You can enter either the amount you got back or the gain (negative for a loss).</p>
<p>When you add a holding period of <code>t</code> years, the annualised return is the yearly compound rate that gives the same result: <code>(1 + ROI)^(1 / t) − 1</code>. This makes investments held for different lengths of time comparable.</p>
<p>Assumptions: one amount in, one amount out; income received along the way (dividends, rent) should be included in the amount returned. Fees and taxes are not deducted unless you include them. If you lose more than you invested, the annualised return is undefined.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Amount invested': '1000', 'Amount returned': '1500', 'Holding period': '2' },
  expect: ['50%', '22.47%'],
};
