import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'date-difference',
  name: 'Date Difference Calculator',
  description: 'Years, months, days, weeks and business days between two dates, with optional times.',
  category: 'time',
  keywords: ['days between', 'date difference', 'how many days', 'duration', 'business days', 'weeks between', 'date calculator'],
  aliases: ['selisih tanggal', 'hitung hari', 'days between dates'],
  icon: 'calendar-range',
  featured: false,
  related: ['add-subtract-days', 'working-days', 'age-calculator', 'countdown'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Days are counted on the calendar, never as 24-hour blocks, so a daylight-saving change cannot add or lose a day. Leap years follow the Gregorian rule: every 4th year, except century years not divisible by 400 (2000 and 2024 are leap years, 1900 is not).</p>
<p>The years-months-days breakdown takes as many whole months as fit, then counts the remaining days. Adding a month keeps the same day number, clamped to the end of shorter months, so 31 January to 28 February 2023 is exactly 1 month.</p>
<p>By default the end date is not counted (Monday to Tuesday is 1 day). Turn on "Include end date" to count both ends. Business days are Monday to Friday, without holidays; use the Working Days tool for your own weekend and holiday list.</p>
<p>With times, the breakdown follows the clock, and total hours are the real elapsed time in your time zone, which can be an hour more or less across a daylight-saving change.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Start date': '2024-01-01', 'End date': '2024-12-31' },
  expect: ['0 years, 11 months, 30 days', '365', '261'],
};
