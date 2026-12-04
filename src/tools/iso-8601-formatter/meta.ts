import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'iso-8601-formatter',
  name: 'ISO 8601 Date Formatter',
  description: 'Format a date-time as ISO 8601, RFC 3339, RFC 2822, HTTP, SQL or your own pattern.',
  category: 'time',
  keywords: ['iso 8601', 'rfc 3339', 'rfc 2822', 'date format', 'week date', 'ordinal date', 'http date', 'sql datetime', 'strftime'],
  aliases: ['date formatter', 'format tanggal', 'iso date'],
  icon: 'calendar-cog',
  featured: false,
  related: ['timestamp-converter', 'unix-timestamp', 'week-number', 'time-zone-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Text without an offset (like <code>2024-03-10 14:30</code> or a date alone) is read as a clock time in the chosen time zone; text with <code>Z</code> or an offset is an exact instant. Long numbers are read as Unix timestamps, and <code>now</code> is the current moment. Anything else is handed to your browser's date parser.</p>
<ul>
<li><strong>ISO 8601 / RFC 3339</strong>: <code>2024-03-10T14:30:00+07:00</code>. The basic form drops the separators.</li>
<li><strong>Week date</strong> <code>YYYY-Www-D</code>: weeks start on Monday and week 1 is the week with the year's first Thursday, so 3 January 2021 is <code>2020-W53-7</code>.</li>
<li><strong>Ordinal date</strong> <code>YYYY-DDD</code>: the day of the year, 001–366.</li>
<li><strong>RFC 2822</strong> (email) uses the zone's offset; the <strong>HTTP date</strong> is always in GMT.</li>
</ul>
<p>Custom pattern tokens follow the common moment.js style: <code>YYYY MM DD HH mm ss SSS</code>, names <code>MMM MMMM ddd dddd</code>, 12-hour <code>hh A</code>, offset <code>Z</code>, ISO week <code>W</code>, Unix <code>X</code>. Names are in English.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Or paste any date': '2024-03-10T07:30:00Z' },
  expect: ['2024-03-10T14:30:00+07:00', '2024-W10-7', '2024-070'],
};
