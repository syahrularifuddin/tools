import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'packing-slip',
  name: 'Packing Slip',
  description: 'Make a packing slip that lists items and quantities, with no prices; print or save as PDF.',
  category: 'business',
  keywords: ['packing slip', 'packing list', 'delivery note', 'shipping', 'pdf'],
  aliases: ['surat jalan', 'daftar kemasan'],
  icon: 'package',
  engine: 'invoice-generator',
  props: { kind: 'packing' },
  related: ['invoice-generator', 'receipt-generator', 'quote-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A packing slip goes in the parcel. It lists items and quantities only, without prices, and adds up the total quantity.</p>
<p>The logo stays in memory only; the PDF is drawn in your browser.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Item 3 qty': '6' },
  expect: ['Total quantity', '54'],
};
