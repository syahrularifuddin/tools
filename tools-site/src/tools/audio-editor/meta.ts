import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-editor',
  name: 'Audio Editor',
  description: 'Trim, fade, change volume, normalize, remove silence, change speed or channels, and save as WAV.',
  category: 'audio',
  keywords: ['audio', 'editor', 'wav', 'mp3', 'trim', 'cut', 'fade', 'volume', 'normalize', 'waveform'],
  aliases: ['edit audio', 'sound editor', 'edit suara', 'potong mp3'],
  icon: 'audio-waveform',
  related: ['audio-trimmer', 'audio-converter', 'audio-inspector', 'normalize-audio'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your browser decodes the file into raw samples in memory (WAV is read directly, other formats by the browser's own decoder). The edits are applied in a fixed order: selection, channels, silence removal, speed, sample rate, gain, normalize, reverse, then fades. The result is written as an uncompressed WAV file.</p>
<ul><li><strong>Gain</strong> multiplies every sample by <code>10^(dB / 20)</code>.</li><li><strong>Normalize</strong> applies one gain so the peak (or RMS) lands on the target.</li><li><strong>Silence</strong> is found in 10 ms blocks below the threshold.</li><li><strong>Speed</strong> resamples with a windowed-sinc filter, so pitch follows speed.</li></ul>
<p>Nothing is uploaded; closing the tab discards everything.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, expect: ['sample-edited.wav', '0:01.00'] };
