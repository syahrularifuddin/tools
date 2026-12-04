import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'bill-generator',
  name: 'Bill Generator',
  description: 'Make a simple bill with items, tax and a due date; print it or download a PDF.',
  category: 'business',
  keywords: ['bill', 'billing', 'statement', 'pdf', 'due date'],
  aliases: ['tagihan', 'buat tagihan', 'nota tagihan'],
  icon: 'receipt-text',
  engine: 'invoice-generator',
  props: { kind: 'bill' },
  related: ['invoice-generator', 'receipt-generator', 'quote-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A bill lists what is owed and when. Total due = <code>(subtotal − discount) + tax</code>.</p>
<p>Lines are rounded to the currency's smallest unit (half away from zero) and summed in whole minor units, so the total always equals the lines you see. The logo stays in memory only; the PDF is drawn in your browser.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Item 2 qty': '4' },
  expect: ['3,552,000'],
};
