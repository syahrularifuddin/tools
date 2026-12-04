import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'proforma-invoice',
  name: 'Pro Forma Invoice',
  description: 'Make a pro forma invoice for prepayment or customs, with items, tax and a validity date.',
  category: 'business',
  keywords: ['proforma', 'pro forma', 'prepayment', 'customs', 'pdf'],
  aliases: ['faktur proforma', 'invoice proforma'],
  icon: 'file-clock',
  engine: 'invoice-generator',
  props: { kind: 'proforma' },
  related: ['invoice-generator', 'receipt-generator', 'quote-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A pro forma invoice is a preliminary bill sent before goods ship or for customs; it is not a tax invoice. Totals work like an invoice.</p>
<p>Lines are rounded to the currency's smallest unit (half away from zero) and summed in whole minor units, so the total always equals the lines you see. The logo stays in memory only; the PDF is drawn in your browser.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Item 1 qty': '5' },
  expect: ['6,160,500'],
};
