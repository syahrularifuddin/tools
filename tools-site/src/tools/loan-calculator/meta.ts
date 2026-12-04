import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'loan-calculator',
  name: 'Loan Calculator',
  description: 'Payment, total interest, payoff date and a full amortization schedule, with optional extra payments.',
  category: 'finance',
  keywords: ['loan', 'payment', 'amortization', 'interest', 'installment', 'schedule', 'payoff', 'credit'],
  aliases: ['kredit', 'cicilan', 'simulasi kredit', 'pinjaman', 'amortization calculator'],
  icon: 'landmark',
  featured: false,
  related: ['emi-calculator', 'mortgage-calculator', 'compound-interest'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The regular payment is the standard annuity formula <code>PMT = P × r / (1 − (1 + r)^−n)</code>, where <code>P</code> is the amount borrowed, <code>r</code> the annual rate divided by the payments per year (12, 26 or 52) and <code>n</code> the number of payments. With a 0 % rate it is simply <code>P / n</code>.</p>
<p>The schedule then runs payment by payment: interest is the remaining balance × <code>r</code>, the rest of the payment (plus any extra) reduces the balance. Every amount is rounded to the currency's smallest unit (whole rupiah, cents), and the last payment is adjusted so principal paid adds up exactly to the loan.</p>
<p>Assumptions: a fixed nominal rate, interest charged on the balance each period (no daily accrual or fees), payments at the end of each period, and the first payment one period after the start date.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Loan amount': '100000000', 'Annual interest rate': '6', 'Loan term': '30' },
  expect: '599,551',
};
