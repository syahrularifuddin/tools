import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'receipt-generator',
  name: 'Receipt Generator',
  description: 'Make a payment receipt with items and tax, then print it or download a PDF.',
  category: 'business',
  keywords: ['receipt', 'payment', 'paid', 'pdf', 'sales receipt'],
  aliases: ['kuitansi', 'kwitansi', 'struk', 'bukti pembayaran'],
  icon: 'receipt',
  engine: 'invoice-generator',
  props: { kind: 'receipt' },
  related: ['invoice-generator', 'receipt-generator', 'quote-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A receipt confirms a payment. The sample uses tax-included prices: the total is what was paid and the tax inside it is <code>total − total ÷ (1 + rate)</code>.</p>
<p>Lines are rounded to the currency's smallest unit (half away from zero) and summed in whole minor units, so the total always equals the lines you see. The logo stays in memory only; the PDF is drawn in your browser.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Item 2 qty': '2' },
  expect: ['1,030,000', '102,072'],
};
