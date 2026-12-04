import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'split-bill',
  name: 'Split Bill',
  description: 'Split a bill with service charge, tax and tip evenly or by shares, to the exact rupiah or cent.',
  category: 'finance',
  keywords: ['split', 'bill', 'restaurant', 'service charge', 'share', 'group', 'dinner', 'per person'],
  aliases: ['patungan', 'bagi tagihan', 'split the bill', 'bill splitter'],
  icon: 'split',
  related: ['tip-calculator', 'vat-calculator', 'discount-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>service = subtotal × service %</code>, <code>tax = (subtotal + service) × tax %</code> (or on the subtotal alone if you switch that off), then the flat tip is added. Each step is rounded half up to the currency's smallest unit.</p>
<p>Evenly: everyone gets <code>total ÷ people</code> rounded down, and the leftover units go one each to the first people. By shares: person <code>i</code> gets <code>total × wᵢ ÷ Σw</code>, rounded down, and the leftover units go to whoever lost the most in rounding (the largest-remainder method). Either way the shares add up to the total exactly.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Bill total': '100000', 'Service charge': '0', Tax: '10', People: '3' },
  expect: '36,667',
};
