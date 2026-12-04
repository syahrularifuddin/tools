import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'time-zone-converter',
  name: 'Time Zone Converter',
  description: 'Convert a date and time from one time zone to several others, with DST and day changes.',
  category: 'time',
  keywords: ['time zone', 'timezone', 'convert', 'utc', 'gmt', 'dst', 'daylight saving', 'meeting', 'offset'],
  aliases: ['zona waktu', 'konversi zona waktu', 'tz converter', 'wib to est'],
  icon: 'globe',
  featured: false,
  related: ['world-clock', 'timestamp-converter', 'iso-8601-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The date and time you enter is a clock time in the "from" zone. It is turned into one exact moment, which is then shown on the clocks of each other zone. Offsets and daylight-saving rules come from your browser's time-zone database (IANA), so they include historical changes.</p>
<p>A day badge such as <code>+1 day</code> means the calendar date there differs from the date you entered.</p>
<p>Around daylight-saving changes some clock times are special. When clocks jump forward (for example 02:00 → 03:00), times inside the jump do not exist; they are moved forward by the length of the jump, so 02:30 becomes 03:30. When clocks go back, times in the repeated hour happen twice; the first one (still on summer time) is used, and the note says when the second one is.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Date and time': '2024-01-15T09:00', 'From time zone': 'America/New_York' },
  expect: ['2024-01-15T23:00:00+09:00', '2024-01-15T14:00:00+00:00'],
};
