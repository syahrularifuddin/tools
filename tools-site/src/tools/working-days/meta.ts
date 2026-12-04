import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'working-days',
  name: 'Working Days Calculator',
  description: 'Count working days between dates with your own weekend and holiday list, or add working days.',
  category: 'time',
  keywords: ['working days', 'business days', 'workdays', 'holidays', 'networkdays', 'weekend', 'deadline'],
  aliases: ['hari kerja', 'hitung hari kerja', 'business day calculator'],
  icon: 'briefcase-business',
  featured: false,
  related: ['date-difference', 'add-subtract-days', 'week-number'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every calendar day in the range is counted, then weekend days and your holidays are removed. A holiday that falls on a weekend day is not subtracted twice. With "Include end date" on (like a spreadsheet's NETWORKDAYS), both the first and last day count.</p>
<p>Choose any weekend days, for example Friday and Saturday. Adding working days does not count the start date: with a Saturday–Sunday weekend, Friday + 1 working day is Monday, and a holiday pushes the result one more day.</p>
<p>Your holiday list is saved only in this browser (and can be exported or imported as a JSON file of <code>{"date": "YYYY-MM-DD", "name": "…"}</code> entries). It never leaves your device.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Start date': '2024-01-01', 'End date': '2024-01-31' },
  expect: '23 of 31 calendar days',
};
