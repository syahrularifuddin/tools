import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'relative-time',
  name: 'Relative Time Calculator',
  description: 'How long ago or from now a date is, live, and what date "3 weeks from now" is.',
  category: 'time',
  keywords: ['time ago', 'from now', 'relative time', 'how long ago', 'how long until', 'weeks from now', 'days ago'],
  aliases: ['berapa lama lagi', 'time since', 'time until'],
  icon: 'history',
  featured: false,
  related: ['countdown', 'date-difference', 'timestamp-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The headline uses your browser's <code>Intl.RelativeTimeFormat</code> with the most natural unit: seconds under 45 s, minutes under 45 min, hours under 22 h, then days, weeks (from about a week), months (from 26 days, 30.44 days each) and years (from about 320 days, 365.24 days each), rounded to the nearest whole unit.</p>
<p>The exact breakdown counts whole calendar years, months and days on the clock in the chosen zone, then hours, minutes and seconds. It updates every second.</p>
<p>For "now plus or minus", seconds, minutes and hours are exact elapsed time. Days and weeks keep the same clock time on the calendar, so across a daylight-saving change "1 day" may be 23 or 25 hours. Months and years keep the day number, clamped to the month end (31 January + 1 month = 28 or 29 February).</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Date and time': '2000-01-01T00:00:00', 'Time zone': 'UTC' },
  expect: ['years ago', 'Saturday, January 1, 2000'],
};
