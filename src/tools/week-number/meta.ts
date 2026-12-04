import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'week-number',
  name: 'Week Number',
  description: 'ISO 8601 week number, day of year and quarter for any date, and the dates of any week.',
  category: 'time',
  keywords: ['week number', 'iso week', 'calendar week', 'kw', 'day of year', 'quarter', 'week of year'],
  aliases: ['minggu ke', 'nomor minggu', 'what week is it', 'kalenderwoche'],
  icon: 'calendar-days',
  featured: false,
  related: ['iso-8601-formatter', 'add-subtract-days', 'working-days'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>ISO 8601 weeks</strong> start on Monday, and week 1 is the week that contains the year's first Thursday (equivalently, 4 January). So 1–3 January can belong to the last week of the previous year, and 29–31 December to week 1 of the next: 3 January 2021 is in <code>2020-W53</code>, and 29 December 2025 is in <code>2026-W01</code>. The year a week belongs to is the ISO week-year. A year has 53 ISO weeks when it starts on a Thursday, or on a Wednesday in a leap year.</p>
<p><strong>US week numbers</strong> start on Sunday, and week 1 is whatever week contains 1 January, even if it is only one day long.</p>
<p>Day of year counts from 1 January = 1; leap years (2000, 2024, but not 1900) have 366 days. Quarters are January–March, April–June, July–September and October–December.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Date: '2021-01-03', 'ISO week-year': '2026', 'Week number': '53' },
  expect: ['2020-W53', 'ISO week-year 2020', '2026-12-28 to 2027-01-03'],
};
