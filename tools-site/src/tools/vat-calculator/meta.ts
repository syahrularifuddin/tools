import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'vat-calculator',
  name: 'VAT / Tax Calculator',
  description: 'Add or remove VAT, GST, PPN or sales tax at any rate: net, tax and gross.',
  category: 'finance',
  keywords: ['vat', 'gst', 'ppn', 'sales tax', 'tax', 'net', 'gross', 'exclusive', 'inclusive'],
  aliases: ['pajak', 'hitung ppn', 'ppn 11%', 'ppn 12%', 'tax calculator', 'gst calculator'],
  icon: 'receipt-text',
  related: ['discount-calculator', 'tip-calculator', 'split-bill'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>Adding tax:</strong> <code>tax = net × rate</code>, <code>gross = net + tax</code>.</p>
<p><strong>Removing tax:</strong> <code>net = gross ÷ (1 + rate)</code>, <code>tax = gross − net</code>. Taking 11 % off a tax-inclusive price is wrong: the tax is 11 % of the net, not of the gross.</p>
<p>Amounts are worked in the currency's smallest unit and rounded half up; when removing tax the tax is whatever is left after rounding the net, so the two always add back to the gross. Indonesia: since 2025 PPN is 12 %, but for most goods it is charged on a base (DPP) of 11/12 of the price, so the tax works out to 11 %; only luxury goods pay the full 12 %.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Amount before tax': '1000000', 'Tax rate': '11' },
  expect: '1,110,000',
};
