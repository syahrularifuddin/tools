import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'expense-report',
  name: 'Expense Report',
  description: 'List expenses for reimbursement and total them; print the report or download a PDF.',
  category: 'business',
  keywords: ['expense report', 'expenses', 'reimbursement', 'claim', 'pdf'],
  aliases: ['laporan pengeluaran', 'reimburse', 'klaim biaya'],
  icon: 'wallet',
  engine: 'invoice-generator',
  props: { kind: 'expense' },
  related: ['invoice-generator', 'receipt-generator', 'quote-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Add one line per expense (put the date in the description). The total to reimburse is the sum of the lines.</p>
<p>Lines are rounded to the currency's smallest unit (half away from zero) and summed in whole minor units, so the total always equals the lines you see. The logo stays in memory only; the PDF is drawn in your browser.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Item 3 qty': '1' },
  expect: ['615,000', 'Total to reimburse'],
};
