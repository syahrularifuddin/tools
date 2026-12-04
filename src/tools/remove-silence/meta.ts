import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'remove-silence',
  name: 'Remove Silence from Audio',
  description: 'Cut silent starts and ends and shorten long pauses in an audio file, with your own threshold.',
  category: 'audio',
  keywords: ['silence', 'remove silence', 'pause', 'trim', 'gap', 'podcast', 'voice'],
  aliases: ['hapus hening', 'potong jeda'],
  icon: 'volume-x',
  related: ['audio-editor', 'audio-converter', 'audio-inspector'],
  engine: 'audio-editor',
  props: { op: 'silence' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The audio is scanned in 10 ms blocks. A block is silent when every channel stays below the threshold; a run of silent blocks at least the minimum length counts as a silence. Silence at the very start and end is removed; pauses in between are shortened to the length you keep, so speech still breathes.</p>
<p>Everything happens in this tab: the file is decoded in memory and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, fill: { 'Minimum silence': '0.1' }, expect: ['sample-no-silence.wav', '0:00.61', 'Shortened 2 silent stretches'] };
