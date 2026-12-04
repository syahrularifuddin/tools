import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'invoice-hours',
  name: 'Hourly Invoice',
  description: 'Invoice hours × hourly rate per task, with tax and discount; print it or download a PDF.',
  category: 'business',
  keywords: ['hourly invoice', 'timesheet', 'hours', 'rate', 'freelance', 'pdf'],
  aliases: ['invoice per jam', 'tagihan jam kerja'],
  icon: 'clock',
  engine: 'invoice-generator',
  props: { kind: 'hours' },
  related: ['invoice-generator', 'receipt-generator', 'quote-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each line is <code>hours × hourly rate</code>; hours can have decimals (7.5 or 22.25).</p>
<p>Lines are rounded to the currency's smallest unit (half away from zero) and summed in whole minor units, so the total always equals the lines you see. The logo stays in memory only; the PDF is drawn in your browser.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Item 1 hours': '10' },
  expect: ['8,437,500'],
};
