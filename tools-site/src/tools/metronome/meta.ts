import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'metronome',
  name: 'Metronome',
  description: 'Steady clicks from 30 to 260 BPM with accents, time signatures, subdivisions and tap tempo.',
  category: 'audio',
  keywords: ['metronome', 'bpm', 'tempo', 'beat', 'click', 'practice', 'music', 'tap tempo', 'time signature'],
  aliases: ['click track', 'tempo'],
  icon: 'metronome',
  related: ['tone-generator', 'noise-generator', 'stopwatch'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Clicks are scheduled on the Web Audio clock, which is sample-accurate. A light timer wakes every 25 ms and books any clicks due in the next 100 ms at exact times (<code>60 / BPM</code> seconds apart, divided by the subdivision), so a busy page or a slow frame can't push a beat late. The beat lights follow the same clock.</p>
<p>Tap tempo averages the gaps between your last taps (up to 8); pausing for more than two seconds starts over.</p>
<p>The first beat of the bar is a higher click, subdivisions are softer, and the volume is capped. If the tab is in the background for long, browsers may slow the timer; the metronome then resyncs rather than playing a burst of late clicks.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Tempo (BPM)': '150' }, expect: '400 ms between beats' };
