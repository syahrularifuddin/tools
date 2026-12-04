import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'simple-interest',
  name: 'Simple Interest Calculator',
  description: 'Interest and total on a principal at a flat rate, for a term in years, months or days.',
  category: 'finance',
  keywords: ['interest', 'simple interest', 'principal', 'rate', 'loan', 'deposit', 'flat rate'],
  aliases: ['bunga tunggal', 'bunga sederhana', 'bunga flat'],
  icon: 'percent',
  featured: false,
  related: ['compound-interest', 'loan-calculator', 'roi-calculator', 'inflation-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Simple interest is paid on the principal only, never on earlier interest: <code>I = P × r × t</code>, where <code>P</code> is the principal, <code>r</code> the annual rate and <code>t</code> the term in years. The total is <code>P + I</code>.</p>
<p>Months are converted as <code>t = months / 12</code>. Days are converted with a day-count basis: <strong>Actual/365</strong> (<code>t = days / 365</code>, common for deposits) or <strong>Actual/360</strong> (<code>t = days / 360</code>, the "banker's year" used by many money-market loans, which gives slightly more interest).</p>
<p>Assumptions: a fixed rate, no compounding, no taxes or fees. Amounts are rounded only for display.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Principal: '10000', 'Annual interest rate': '5', Term: '3', Unit: 'years' },
  expect: ['11,500', '1,500'],
};
