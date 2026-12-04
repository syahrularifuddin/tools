import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'countdown-timer',
  name: 'Countdown Timer',
  description: 'Count down hours, minutes and seconds with an alarm, the end time and the time left in the tab title.',
  category: 'timers',
  keywords: ['countdown', 'timer', 'alarm', 'kitchen timer', 'minutes', 'egg timer'],
  aliases: ['hitung mundur', 'count down'],
  icon: 'hourglass',
  related: ['pomodoro', 'stopwatch'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>When you press Start the timer works out the clock time it should end at, and every update shows <code>end − now</code>, rounded up to the second. Because it doesn't count ticks, it stays accurate in a background tab, after the computer sleeps, or when the page is busy.</p>
<p>The alarm is booked in advance on the Web Audio clock, so it rings on time even if the browser slows the page down in the background. It is three groups of short beeps at a capped volume. The tab title shows the time left so you can see it from other tabs.</p>
<p>While running, the page asks the browser to keep the screen on (Wake Lock).</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Hours: '1', Minutes: '30', Seconds: '15' }, expect: '1:30:15' };
