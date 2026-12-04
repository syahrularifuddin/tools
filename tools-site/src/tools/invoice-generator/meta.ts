import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'invoice-generator',
  name: 'Invoice Generator',
  description: 'Make an invoice with line items, discount and tax, then print it or download a PDF.',
  category: 'business',
  keywords: ['invoice', 'billing', 'pdf', 'line items', 'tax', 'vat', 'ppn', 'discount', 'template'],
  aliases: ['faktur', 'invoice maker', 'buat invoice', 'tagihan', 'nota'],
  icon: 'file-text',
  related: ['receipt-generator', 'quote-generator', 'invoice-hours', 'vat-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each line is <code>quantity × unit price</code>, rounded to the currency's smallest unit (half away from zero). The subtotal is the sum of the rounded lines. A percentage discount is <code>subtotal × rate</code>, rounded once.</p>
<p><strong>Tax extra:</strong> <code>tax = (subtotal − discount) × rate</code>, added to the total. <strong>Tax included:</strong> prices already contain the tax, so the total is <code>subtotal − discount</code> and the tax shown is <code>total − total ÷ (1 + rate)</code>, rounded once.</p>
<p>All sums are done in whole minor units (cents, or whole rupiah), so the total always equals the lines you see. The currency comes from Settings.</p>
<p>Your details are kept in this tab unless you switch on "Remember my inputs". The logo stays in memory only and is never saved or put in a link. The PDF is drawn in your browser with a standard font; characters it can't show become "?".</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Item 1 qty': '2' },
  expect: ['19,824,600', 'Total due'],
};
