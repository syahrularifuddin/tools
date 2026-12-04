import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'quote-generator',
  name: 'Quote Generator',
  description: 'Write a price quotation with items, discount, tax and a valid-until date; print or save as PDF.',
  category: 'business',
  keywords: ['quote', 'quotation', 'estimate', 'proposal', 'pdf'],
  aliases: ['penawaran harga', 'surat penawaran', 'estimasi biaya'],
  icon: 'file-pen-line',
  engine: 'invoice-generator',
  props: { kind: 'quote' },
  related: ['invoice-generator', 'receipt-generator', 'quote-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A quotation offers prices before work starts. Set a valid-until date; the totals work like an invoice: <code>(subtotal − discount) × (1 + tax rate)</code>.</p>
<p>Lines are rounded to the currency's smallest unit (half away from zero) and summed in whole minor units, so the total always equals the lines you see. The logo stays in memory only; the PDF is drawn in your browser.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Item 2 qty': '6' },
  expect: ['18,981,000'],
};
