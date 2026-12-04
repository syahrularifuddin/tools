import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-volume',
  name: 'Audio Volume Changer',
  description: 'Make an audio file louder or quieter by a number of decibels and save it as WAV.',
  category: 'audio',
  keywords: ['volume', 'gain', 'louder', 'quieter', 'boost', 'amplify', 'decibel', 'db'],
  aliases: ['perbesar suara', 'volume booster', 'amplify audio'],
  icon: 'volume-2',
  related: ['audio-editor', 'audio-converter', 'audio-inspector'],
  engine: 'audio-editor',
  props: { op: 'volume' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every sample is multiplied by <code>10^(dB / 20)</code>: +6 dB roughly doubles the amplitude, −6 dB halves it. If the result goes above 0 dBFS it would clip in a 16 or 24-bit file; the tool warns you, and 32-bit float keeps it intact.</p>
<p>Everything happens in this tab: the file is decoded in memory and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, fill: { Gain: '-6' }, expect: ['sample-volume.wav', 'result peak −12.0 dBFS'] };
