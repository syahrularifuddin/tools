import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'credit-note',
  name: 'Credit Note',
  description: 'Make a credit note with negative lines that refers to the original invoice; print or save as PDF.',
  category: 'business',
  keywords: ['credit note', 'credit memo', 'refund', 'return', 'pdf'],
  aliases: ['nota kredit', 'nota retur'],
  icon: 'file-minus',
  engine: 'invoice-generator',
  props: { kind: 'credit' },
  related: ['invoice-generator', 'receipt-generator', 'quote-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A credit note reduces what a customer owes. Enter credited amounts as negative prices: the tax and total come out negative, rounded symmetrically (−1.005 → −1.01).</p>
<p>Lines are rounded to the currency's smallest unit (half away from zero) and summed in whole minor units, so the total always equals the lines you see. The logo stays in memory only; the PDF is drawn in your browser.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Item 1 qty': '2' },
  expect: ['999,000', 'Total credit'],
};
