import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'stopwatch',
  name: 'Stopwatch',
  description: 'Time anything to the hundredth of a second, with laps, fastest/slowest highlights and keyboard keys.',
  category: 'timers',
  keywords: ['stopwatch', 'timer', 'lap', 'split', 'chronometer', 'race', 'time'],
  aliases: ['stop watch', 'pencatat waktu'],
  icon: 'watch',
  related: ['countdown-timer', 'pomodoro', 'metronome'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The stopwatch stores the clock time when you press Start and shows <code>now − start</code> (plus any time banked before a pause). It never counts ticks, so it stays right even when the tab is in the background or the page was slowed down.</p>
<p>Each Lap records the total elapsed time (the split). A lap's own time is <code>split − previous split</code>. With two or more laps, the fastest and slowest are marked.</p>
<p>While running, the page asks the browser to keep the screen on (Wake Lock) and releases it when you stop. Shortcuts work whenever you're not typing in a field: <code>Space</code> start/stop, <code>L</code> lap, <code>R</code> reset.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['00:00.00', 'Press Lap while running'] };
