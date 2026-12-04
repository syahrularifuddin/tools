import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'mortgage-calculator',
  name: 'Mortgage Calculator',
  description: 'Monthly home loan payment with down payment, property tax, insurance and PMI, plus loan-to-value.',
  category: 'finance',
  keywords: ['mortgage', 'home loan', 'house', 'down payment', 'ltv', 'pmi', 'property tax', 'amortization'],
  aliases: ['kpr', 'kredit rumah', 'cicilan rumah', 'home loan calculator'],
  icon: 'house',
  engine: 'loan-calculator',
  props: { preset: 'mortgage' },
  related: ['loan-calculator', 'emi-calculator', 'compound-interest'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Loan = home price − down payment, and loan-to-value (LTV) = loan ÷ price. Principal and interest use the annuity formula <code>M = L × r / (1 − (1 + r)^−n)</code> with <code>r</code> = annual rate ÷ 12 and <code>n</code> = months.</p>
<p>The monthly payment adds one twelfth of the yearly property tax and home insurance, the monthly HOA or maintenance fee, and PMI (<code>loan × PMI rate ÷ 12</code>) for as long as the balance is above 80 % of the home price.</p>
<p>Assumptions: a fixed rate for the whole term (many Indonesian KPR loans are fixed only for the first years, then float), tax and insurance that stay the same every year, amounts rounded to the currency's smallest unit with the last payment settling the difference.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Home price': '500000000', 'Down payment': '20', 'Annual interest rate': '7', 'Loan term': '30' },
  expect: '2,661,210',
};
