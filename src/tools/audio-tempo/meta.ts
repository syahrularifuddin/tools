import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-tempo',
  name: 'Audio Tempo Changer',
  description: 'Speed audio up or slow it down (0.5× to 2×) without changing its pitch, and save it as WAV.',
  category: 'audio',
  keywords: ['tempo', 'time stretch', 'slow down', 'speed up', 'bpm', 'audio', 'wav', 'mp3', 'practice', 'transcribe'],
  aliases: ['time stretch', 'slow down music', 'ubah tempo lagu', 'perlambat audio'],
  icon: 'gauge',
  related: ['audio-pitch', 'audio-speed', 'audio-editor'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file is decoded in your browser and cut into overlapping 40 ms slices. Output slices are laid down at a steady step, but read from the input at <code>tempo ×</code> that step, so the result is <code>1 / tempo</code> as long. Before each slice is added, it is nudged by up to 10 ms to where its waveform best matches the end of the previous slice (WSOLA, waveform-similarity overlap-add), so the cycles of the sound line up and the pitch stays the same.</p>
<p>The work runs in a background thread; nothing is uploaded. Speech and steady music stretch cleanly; sharp drum hits can smear or double at large changes. To change pitch along with speed, like a tape, use Audio Speed Changer instead.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, expect: ['sample-tempo.wav', '0:00.80'] };
