import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'purchase-order',
  name: 'Purchase Order',
  description: 'Write a purchase order to a supplier with items, tax and a delivery date; print or save as PDF.',
  category: 'business',
  keywords: ['purchase order', 'po', 'procurement', 'supplier', 'pdf'],
  aliases: ['surat pesanan', 'pesanan pembelian'],
  icon: 'clipboard-list',
  engine: 'invoice-generator',
  props: { kind: 'po' },
  related: ['invoice-generator', 'receipt-generator', 'quote-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A purchase order is sent by the buyer to a supplier. Order total = <code>(subtotal − discount) + tax</code>.</p>
<p>Lines are rounded to the currency's smallest unit (half away from zero) and summed in whole minor units, so the total always equals the lines you see. The logo stays in memory only; the PDF is drawn in your browser.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Item 2 qty': '10' },
  expect: ['18,648,000'],
};
