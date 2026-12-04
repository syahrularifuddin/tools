import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'stereo-to-mono',
  name: 'Stereo to Mono',
  description: 'Mix a stereo file down to mono, keep only the left or right channel, or swap the two.',
  category: 'audio',
  keywords: ['stereo', 'mono', 'channels', 'left', 'right', 'swap', 'downmix'],
  aliases: ['stereo ke mono', 'gabung channel'],
  icon: 'merge',
  related: ['audio-editor', 'audio-converter', 'audio-inspector'],
  engine: 'audio-editor',
  props: { op: 'channels' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Mixing averages the channels sample by sample (<code>(L + R) / 2</code>), so nothing clips. Left or right only keeps one side, useful when one microphone was louder. Swap exchanges left and right and stays stereo.</p>
<p>Everything happens in this tab: the file is decoded in memory and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, expect: ['sample-mono.wav', 'mono'] };
