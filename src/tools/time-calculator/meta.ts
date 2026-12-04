import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'time-calculator',
  name: 'Time Calculator',
  description: 'Add or subtract hours, minutes and seconds from a clock time, or find the time between two times.',
  category: 'time',
  keywords: ['time calculator', 'add time', 'subtract time', 'hours between', 'clock', 'shift length', 'overnight'],
  aliases: ['kalkulator jam', 'hitung jam', 'time between times'],
  icon: 'clock-plus',
  featured: false,
  related: ['duration-calculator', 'date-difference', 'world-clock'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A clock time is counted in seconds from midnight. Adding a duration can run past midnight; the result wraps around 24 hours and the number of whole days carried is shown, e.g. <code>22:30 + 3:15 = 01:45 (+1 day)</code>. Subtracting past midnight shows <code>−1 day</code>.</p>
<p>"Time between" subtracts the start from the end. If the end is earlier than the start, it is taken as the next day, so 22:00 to 06:30 is 8 h 30 min (an overnight shift). Plain clock times have no date or time zone, so daylight-saving changes are not applied; use the Date Difference tool with times for that.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Start time': '13:45:20', Duration: '2:30:50' },
  expect: '16:16:10',
};
