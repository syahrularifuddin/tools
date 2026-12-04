import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'sip-calculator',
  name: 'SIP Calculator',
  description: 'Future value of a monthly investment plan, with an optional yearly step-up and a year-by-year view.',
  category: 'finance',
  keywords: ['sip', 'systematic investment plan', 'monthly investment', 'mutual fund', 'step-up', 'future value'],
  aliases: ['investasi rutin', 'reksa dana bulanan', 'dca', 'dollar cost averaging'],
  icon: 'repeat',
  featured: false,
  related: ['compound-interest', 'savings-goal', 'cagr-calculator', 'inflation-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A SIP (systematic investment plan) invests a fixed amount every month. This calculator uses the common Indian SIP convention: the annual return <code>r</code> is turned into a monthly rate <code>i = r / 12</code>, compounded monthly, and each instalment is invested at the <strong>start</strong> of the month.</p>
<p>For a flat SIP of <code>P</code> a month for <code>n</code> months that gives <code>FV = P × ((1 + i)^n − 1) / i × (1 + i)</code>. For example 5,000 a month at 12 % for 10 years grows to about 1,161,695.</p>
<p>With a step-up of <code>s</code> %, the monthly amount rises by <code>s</code> % after every 12 instalments. The balance is simulated month by month, so the year-by-year table and the chart match the headline figure.</p>
<p>Assumptions: a constant return (real markets vary), no taxes, exit loads or fees. This is an estimate, not a forecast.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Monthly investment': '5000', 'Expected annual return': '12', Years: '10', 'Annual step-up': '0' },
  expect: '1,161,695',
};
