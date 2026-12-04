import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'reverse-audio',
  name: 'Reverse Audio',
  description: 'Play an audio file backwards and save the reversed sound as WAV.',
  category: 'audio',
  keywords: ['reverse', 'backwards', 'audio', 'wav', 'mp3', 'backmask'],
  aliases: ['balik audio', 'audio terbalik'],
  icon: 'undo-2',
  related: ['audio-editor', 'audio-converter', 'audio-inspector'],
  engine: 'audio-editor',
  props: { op: 'reverse' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The samples of every channel are put in the opposite order, so the file plays from the end to the start. Length, sample rate and level don't change.</p>
<p>Everything happens in this tab: the file is decoded in memory and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, expect: ['sample-reversed.wav', '0:01.00'] };
