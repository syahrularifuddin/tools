import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'noise-generator',
  name: 'Noise Generator',
  description: 'White, pink and brown noise for focus or sleep, with a fade-out timer. Generated in your browser.',
  category: 'audio',
  keywords: ['white noise', 'pink noise', 'brown noise', 'sleep', 'focus', 'masking', 'rain', 'timer'],
  aliases: ['brownian noise', 'red noise', 'suara bising'],
  icon: 'audio-lines',
  related: ['tone-generator', 'metronome', 'pomodoro'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>White noise is a stream of independent random samples from <code>crypto.getRandomValues</code>, so every frequency has equal energy. Pink noise passes it through Paul Kellet's filter (six one-pole filters summed), which lowers the level by about 3 dB per octave. Brown noise integrates the white noise with a small leak (<code>y = (y + 0.02·x) / 1.02</code>), lowering it by 6 dB per octave.</p>
<p>Six seconds of noise are generated in the page and looped; the last quarter second is cross-faded into the start so the loop has no click. Each colour is scaled to the same RMS level so switching doesn't jump in loudness, and the gain is capped at 0.5.</p>
<p>The sleep timer lowers the volume to silence over the last 30 seconds and then stops. Nothing is downloaded.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Sleep timer': '15' }, expect: 'Stops after 15 min' };
