import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-inspector',
  name: 'Audio Inspector',
  description: 'Format, duration, sample rate, channels, peak, RMS and loudness (LUFS) of an audio file, with its waveform.',
  category: 'audio',
  keywords: ['audio', 'info', 'metadata', 'sample rate', 'bit depth', 'lufs', 'loudness', 'peak', 'rms', 'wav', 'mp3', 'analyzer'],
  aliases: ['audio analyzer', 'audio info', 'loudness meter', 'cek audio'],
  icon: 'file-audio',
  related: ['audio-waveform', 'audio-spectrogram', 'normalize-audio', 'audio-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The format is read from the file's first bytes (WAV header, FLAC, Ogg, MP3, MP4, WebM or AIFF signatures). WAV files are decoded by our own reader, so the sample rate and bit depth are exact; other formats are decoded by your browser at the rate stored in the file where it can be read (otherwise 48 kHz).</p>
<ul>
<li><strong>Peak</strong>: the largest sample, in dBFS (0 dBFS is full scale).</li>
<li><strong>RMS</strong>: <code>20·log10(√(mean of x²))</code>. A full-scale sine is −3.01 dBFS RMS.</li>
<li><strong>Loudness</strong>: integrated loudness after ITU-R BS.1770: K-weighting filters, 400 ms blocks overlapping by 75 %, an absolute gate at −70 LUFS and a relative gate 10 LU below the ungated mean. Every channel weighs 1, so 5.1 files read slightly off. Streaming services aim for about −14 LUFS; broadcast for −23.</li>
<li><strong>DC offset</strong>: the average sample value; anything above about 0.1 % suggests a recording fault.</li>
<li><strong>Clipped samples</strong>: samples at or within 0.01 % of full scale.</li>
</ul>
<p>The bitrate is the file size divided by the duration, so it includes headers and cover art.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'Audio file': 'sample.wav' },
  expect: ['WAV (PCM 16-bit)', '22,050 Hz', 'Stereo', '−6.0 dBFS'],
};
