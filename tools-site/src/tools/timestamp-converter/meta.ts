import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'timestamp-converter',
  name: 'Timestamp Converter',
  description: 'Convert Unix timestamps in seconds, ms, µs or ns to dates in any time zone, and back.',
  category: 'time',
  keywords: ['unix', 'epoch', 'timestamp', 'posix', 'seconds', 'milliseconds', 'iso 8601', 'convert'],
  aliases: ['epoch converter', 'unix time converter', 'konversi timestamp'],
  icon: 'binary',
  featured: false,
  related: ['unix-timestamp', 'iso-8601-formatter', 'time-zone-converter', 'relative-time'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A Unix timestamp counts time since 1970-01-01 00:00:00 UTC, ignoring leap seconds. Negative values are dates before 1970.</p>
<p>The unit is guessed from the number of digits: up to 11 digits is seconds, up to 14 is milliseconds, up to 17 is microseconds, and longer is nanoseconds. Pick the unit yourself if the guess is wrong (for example milliseconds in early 1970). The value is kept exactly as a big integer, so nanoseconds are not rounded.</p>
<p>Going the other way, the date and time is read as a clock time in the chosen zone. If clocks jump forward there (a daylight-saving gap), a skipped time is moved forward by the gap; if clocks go back, a repeated time uses the first occurrence.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Unix timestamp': '1700000000', 'Show in time zone': 'America/New_York' },
  expect: ['2023-11-14T22:13:20.000Z', '2023-11-14T17:13:20.000-05:00'],
};
