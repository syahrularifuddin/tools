import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-speed',
  name: 'Audio Speed Changer',
  description: 'Speed up or slow down audio like a tape, where the pitch rises or falls with the speed.',
  category: 'audio',
  keywords: ['speed', 'faster', 'slower', 'playback rate', 'pitch', 'tape', 'nightcore'],
  aliases: ['percepat audio', 'perlambat audio'],
  icon: 'gauge',
  related: ['audio-editor', 'audio-converter', 'audio-inspector'],
  engine: 'audio-editor',
  props: { op: 'speed' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The audio is resampled with a windowed-sinc (Lanczos) filter and played back at the original rate, so 1.25× is 20 % shorter and about 3.9 semitones higher (<code>12 · log2(speed)</code>). To change the tempo but keep the pitch, use the tempo changer.</p>
<p>Everything happens in this tab: the file is decoded in memory and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, expect: ['sample-speed.wav', '0:00.80'] };
