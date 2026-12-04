import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-spectrogram',
  name: 'Audio Spectrogram',
  description: 'See the frequencies in an audio file over time as a coloured spectrogram, and save it as PNG.',
  category: 'audio',
  keywords: ['spectrogram', 'spectrum', 'fft', 'stft', 'frequency', 'analyzer', 'audio', 'sonogram'],
  aliases: ['spektrogram', 'frequency analyzer', 'sonogram'],
  icon: 'chart-area',
  related: ['audio-inspector', 'audio-waveform', 'frequency-sweep'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The audio is mixed to mono and cut into overlapping frames. Each frame is multiplied by a Hann window and run through a fast Fourier transform (our own radix-2 FFT, in a background worker). Each column of the picture is one frame; each row is a frequency band, with the strongest bin in the band shown.</p>
<p>Levels are in dBFS: a full-scale sine reads 0 dB. The colour runs from the dynamic range below full scale (darkest) up to 0 dB (brightest). The frequency resolution is <code>sample rate ÷ FFT size</code>, so a larger FFT separates close notes but smears quick changes.</p>
<p>The picture is up to 1,600 columns wide and 512 rows high. The file is never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, expect: ['sample-spectrogram.png', '345 × 512 px'] };
