import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'tone-generator',
  name: 'Tone Generator',
  description: 'Play a sine, square, sawtooth or triangle tone from 20 Hz to 20 kHz, by frequency or note name.',
  category: 'audio',
  keywords: ['tone', 'frequency', 'hz', 'sine', 'oscillator', 'hearing', 'test', 'tuning', 'sweep'],
  aliases: ['frequency generator', 'test tone', 'nada'],
  icon: 'audio-waveform',
  related: ['noise-generator', 'metronome'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The tone is made in your browser by a Web Audio oscillator. Note names use twelve-tone equal temperament with A4 = 440 Hz: <code>f = 440 × 2^((n − 69) / 12)</code>, where <code>n</code> is the MIDI note number (C4 = 60, so C4 ≈ 261.63 Hz).</p>
<p>The slider is logarithmic, so each octave takes the same distance. Volume fades in and out over about 50 ms to avoid clicks, and the gain never goes above 0.5. A sweep glides exponentially, which sounds like an even pitch change.</p>
<p>Your speakers and ears are the limit: most laptop speakers can't reproduce much below 100 Hz, and adult hearing often stops below 16 kHz.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Note: 'C4' }, expect: '261.63 Hz' };
