import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'add-subtract-days',
  name: 'Add or Subtract Days',
  description: 'Add or subtract days, weeks, months, years or business days from a date.',
  category: 'time',
  keywords: ['add days', 'subtract days', 'date calculator', 'days from today', 'add months', 'business days', 'due date'],
  aliases: ['tambah hari', 'date plus days', 'what date is'],
  icon: 'calendar-plus',
  featured: false,
  related: ['date-difference', 'working-days', 'week-number'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Days and weeks move along the calendar, so leap days (29 February in 2000, 2024…, but not 1900) and daylight-saving changes are handled without drift.</p>
<p>Months and years keep the same day number. If that day does not exist in the target month, the result is the month's last day: <code>Jan 31 + 1 month = Feb 29</code> in a leap year and <code>Feb 28</code> otherwise, and <code>Feb 29 + 1 year = Feb 28</code>.</p>
<p>Business days skip Saturdays and Sundays and do not count the start date, so Friday + 1 business day is the next Monday.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Start date': '2024-01-31', Amount: '1', Unit: 'months' },
  expect: ['2024-02-29', 'Thursday'],
};
