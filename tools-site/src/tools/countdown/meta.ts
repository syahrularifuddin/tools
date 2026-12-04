import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'countdown',
  name: 'Countdown to a Date',
  description: 'A live countdown in days, hours, minutes and seconds to any date and time, in any time zone.',
  category: 'time',
  keywords: ['countdown', 'days until', 'time until', 'event', 'new year', 'count up', 'days left'],
  aliases: ['hitung mundur', 'berapa hari lagi', 'days until christmas'],
  icon: 'hourglass',
  featured: false,
  related: ['relative-time', 'date-difference', 'world-clock', 'age-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The target is a clock time in the chosen time zone, turned into one exact moment (a skipped daylight-saving time moves forward; a repeated one uses the first occurrence). Every quarter second the page compares it with your device clock, so the countdown stays right even after the tab has been in the background.</p>
<p>Time left is real elapsed time: days are 24-hour blocks, so a countdown across a daylight-saving change is an hour shorter or longer than the calendar suggests. Seconds round up, so it reads 0 exactly at the target. After the target, it counts up and says the date has passed.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Target date and time': '2000-01-01T00:00', 'Time zone': 'UTC' },
  expect: ['This date has passed', 'Saturday, January 1, 2000'],
};
