import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'rule-of-72',
  name: 'Rule of 72 Calculator',
  description: 'How long money takes to double at a rate, or the rate needed to double in N years, vs the exact answer.',
  category: 'finance',
  keywords: ['rule of 72', 'doubling time', 'double', 'rule of 70', 'rule of 69', 'growth'],
  aliases: ['aturan 72', 'doubling calculator', 'rule of 70'],
  icon: 'hourglass',
  featured: false,
  related: ['compound-interest', 'cagr-calculator', 'inflation-calculator', 'sip-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>At an annual rate of <code>R</code> % compounded once a year, money doubles in exactly <code>t = ln 2 / ln(1 + R/100)</code> years. The rule of 72 approximates this with <code>t ≈ 72 / R</code>; the rule of 70 uses 70 and the rule of 69.3 uses 69.3.</p>
<p>69.3 is <code>100 × ln 2</code>, so the rule of 69.3 is exact for continuous compounding. For yearly compounding, 72 is the most accurate around 6–10 %, which is why it is the popular one (it also divides evenly by 2, 3, 4, 6, 8, 9 and 12).</p>
<p>In reverse, the exact rate to double in <code>N</code> years is <code>2^(1/N) − 1</code>, and the rules give <code>72 / N</code> % and so on. At 0 % or a negative rate money never doubles.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Annual return': '8' },
  expect: ['9.01 years', '9 years'],
};
