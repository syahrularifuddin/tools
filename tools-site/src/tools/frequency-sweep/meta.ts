import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'frequency-sweep',
  name: 'Frequency Sweep Generator',
  description: 'Make a sine sweep from one frequency to another, linear or logarithmic, and save it as WAV.',
  category: 'audio',
  keywords: ['sweep', 'chirp', 'frequency', 'sine', 'speaker test', 'hearing', 'wav', 'hz'],
  aliases: ['sine sweep', 'tone sweep', 'chirp generator', 'sapuan frekuensi'],
  icon: 'audio-lines',
  related: ['tone-generator', 'binaural-beats', 'audio-spectrogram'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The sweep is a sine wave whose frequency glides from the start to the end value. A <strong>linear</strong> sweep changes by the same number of hertz each second: <code>f(t) = f₀ + (f₁ − f₀)·t/T</code>. A <strong>logarithmic</strong> (exponential) sweep spends the same time on every octave: <code>f(t) = f₀·(f₁/f₀)^(t/T)</code>.</p>
<p>The phase is the exact integral of the frequency (for the log sweep <code>φ(t) = 2π·f₀·T·((f₁/f₀)^(t/T) − 1) / ln(f₁/f₀)</code>), so the wave never jumps. Each end fades over 10 ms to avoid clicks.</p>
<p>The WAV is saved at the volume you set, which is capped at half of full scale (−6 dBFS). Playback goes through a limiter. Start quietly: speakers and ears are more sensitive between 2 and 5 kHz.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Start frequency': '100', 'End frequency': '10000', Duration: '1' },
  expect: ['sweep-100-10000hz.wav', '1,000 Hz'],
};
