import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'normalize-audio',
  name: 'Normalize Audio',
  description: 'Bring an audio file to a target peak or average (RMS) level in dBFS, without clipping.',
  category: 'audio',
  keywords: ['normalize', 'normalise', 'loudness', 'peak', 'rms', 'level', 'dbfs', 'gain'],
  aliases: ['normalisasi audio', 'samakan volume'],
  icon: 'chart-spline',
  related: ['audio-editor', 'audio-converter', 'audio-inspector'],
  engine: 'audio-editor',
  props: { op: 'normalize' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>Peak</strong> applies one gain so the loudest sample lands on the target (−1 dBFS by default). <strong>RMS</strong> targets the average level instead, which matches perceived loudness better; its gain stops where the peak would pass 0 dBFS.</p><p>The gain is <code>10^(target / 20) ÷ level</code>, the same for every sample, so the dynamics don't change.</p>
<p>Everything happens in this tab: the file is decoded in memory and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, expect: ['sample-normalized.wav', 'Normalized by +5.0 dB'] };
