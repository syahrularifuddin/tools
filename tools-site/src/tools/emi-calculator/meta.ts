import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'emi-calculator',
  name: 'EMI Calculator',
  description: 'Equated monthly instalment for any loan, with the principal and interest split.',
  category: 'finance',
  keywords: ['emi', 'equated monthly instalment', 'installment', 'loan', 'tenure', 'monthly payment'],
  aliases: ['angsuran', 'cicilan bulanan', 'emi'],
  icon: 'calendar-clock',
  engine: 'loan-calculator',
  props: { preset: 'emi' },
  related: ['loan-calculator', 'mortgage-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)</code>, where <code>P</code> is the loan amount, <code>r</code> the annual rate ÷ 12 and <code>n</code> the tenure in months. At 0 % it is <code>P / n</code>.</p>
<p>Each month, interest is the outstanding balance × <code>r</code>; the rest of the EMI repays principal. Amounts are rounded to the currency's smallest unit and the last instalment absorbs the rounding, so the schedule adds up exactly.</p>
<p>Assumptions: a fixed reducing-balance rate (not a flat rate), no processing fees or insurance, first EMI one month after the start date.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Loan amount': '1000000', 'Interest rate (p.a.)': '10', 'Loan tenure': '12' },
  expect: '87,916',
};
