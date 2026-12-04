import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'discount-calculator',
  name: 'Discount Calculator',
  description: 'Final price, savings and the real total when discounts stack, like 20 % then 10 %.',
  category: 'finance',
  keywords: ['discount', 'sale', 'percent off', 'price', 'savings', 'stacked discount', 'coupon'],
  aliases: ['diskon', 'potongan harga', 'kalkulator diskon', 'percent off calculator'],
  icon: 'tag',
  related: ['vat-calculator', 'unit-price-comparison', 'tip-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each discount applies to the price left by the one before: <code>final = price × (1 − d₁) × (1 − d₂) …</code>. So 20 % then 10 % is <code>0.8 × 0.9 = 0.72</code> of the price, a 28 % discount, not 30 %. An amount off is subtracted at its place in the order and can't take the price below zero.</p>
<p>Effective discount = <code>(price − final) ÷ price</code>. Amounts are worked in the currency's smallest unit and each step is rounded half up, the way a till does it.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Price: '200000', 'Discount 1': '20', 'Discount 2': '10' },
  expect: ['144,000', '28%'],
};
