import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'duration-calculator',
  name: 'Duration Calculator',
  description: 'Add and subtract durations like 1:30:00 or 1h 30m, and convert ISO 8601 durations.',
  category: 'time',
  keywords: ['duration', 'add hours', 'sum time', 'hours minutes seconds', 'iso 8601 duration', 'timesheet', 'decimal hours'],
  aliases: ['jumlah jam', 'total durasi', 'hours calculator', 'time sheet'],
  icon: 'timer',
  featured: false,
  related: ['time-calculator', 'date-difference', 'iso-8601-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each line is one duration. <code>1:30</code> means 1 hour 30 minutes and <code>1:30:15</code> adds 15 seconds; hours can go past 24. Units can be written as <code>d h m s ms</code> or as words (<code>2 days 3 hours</code>), with decimals (<code>1.5h</code>). A line starting with <code>-</code> is subtracted. Everything is added up in whole milliseconds, so there is no rounding drift.</p>
<p>ISO 8601 durations are read and written too: <code>PT90M</code> is normalised to <code>PT1H30M</code>, and <code>P1DT2H30M</code> is 26.5 hours. A day here is exactly 24 hours. Years (<code>Y</code>) and months (<code>M</code> before <code>T</code>) are refused, because their length depends on the calendar.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Durations: '1:30:00\n45m' },
  expect: ['2:15:00', 'PT2H15M'],
};
