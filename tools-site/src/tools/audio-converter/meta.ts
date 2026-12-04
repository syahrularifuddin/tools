import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-converter',
  name: 'Audio Converter',
  description: 'Convert MP3, OGG, FLAC, M4A, WebM and other audio your browser plays into WAV (16, 24 or 32-bit).',
  category: 'audio',
  keywords: ['convert', 'audio', 'mp3 to wav', 'ogg', 'flac', 'm4a', 'webm', 'wav', 'sample rate'],
  aliases: ['konversi audio', 'ubah format audio', 'mp3 ke wav'],
  icon: 'file-audio',
  related: ['audio-editor', 'audio-inspector', 'audio-speed'],
  engine: 'audio-editor',
  props: { op: 'convert' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your browser decodes the file (any format it can play) into raw samples, and this page writes them as an uncompressed WAV: 16-bit PCM plays everywhere, 24-bit and 32-bit float keep more detail for editing. Optionally resample to another rate with a windowed-sinc filter.</p><p>Encoding to MP3 or AAC isn't offered: browsers have no built-in encoder for them.</p>
<p>Everything happens in this tab: the file is decoded in memory and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, expect: ['16-bit PCM', '0:01.00'] };
