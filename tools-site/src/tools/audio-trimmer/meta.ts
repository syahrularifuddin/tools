import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-trimmer',
  name: 'Audio Trimmer',
  description: 'Cut an audio file to the part you want, or remove a section, and save it as WAV.',
  category: 'audio',
  keywords: ['trim', 'cut', 'audio', 'mp3', 'wav', 'clip', 'crop', 'shorten'],
  aliases: ['potong audio', 'audio cutter', 'mp3 cutter'],
  icon: 'scissors',
  related: ['audio-editor', 'audio-converter', 'audio-inspector'],
  engine: 'audio-editor',
  props: { op: 'trim' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Open a file, then drag across the waveform or type the start and end (seconds or <code>m:ss.cc</code>). Choose to keep only the selection or to remove it and join the rest. Cuts are sample-accurate.</p><p>The result plays right here and saves as WAV.</p>
<p>Everything happens in this tab: the file is decoded in memory and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, fill: { Start: '0.25', End: '0.75' }, expect: ['sample-trimmed.wav', '0:00.50'] };
