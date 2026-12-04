import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pomodoro',
  name: 'Pomodoro Timer',
  description: 'Focus and break rounds with a long break every few rounds, a sound at each change and the time in the tab.',
  category: 'timers',
  keywords: ['pomodoro', 'focus', 'work', 'break', 'productivity', 'study', 'timer', 'tomato'],
  aliases: ['pomodoro technique', 'focus timer', 'timer belajar'],
  icon: 'apple',
  related: ['countdown-timer', 'stopwatch', 'noise-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The Pomodoro technique alternates focused work with short breaks: by default 25 minutes of focus, a 5-minute break, and after every 4 focus rounds a 15-minute break.</p>
<p>Each phase ends at a clock time worked out when it starts; the display shows <code>end − now</code>. With auto-start on, the next phase begins exactly when the previous one ended, so a tab that slept catches up correctly. The sound for each phase end is booked in advance on the Web Audio clock at a capped volume.</p>
<p>While running, the tab title shows the time left and the page keeps the screen on (Wake Lock).</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Focus: '50' }, expect: '50:00' };
