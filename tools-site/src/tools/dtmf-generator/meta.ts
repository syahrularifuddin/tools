import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'dtmf-generator',
  name: 'DTMF Tone Generator',
  description: 'Play phone keypad tones and save a dialling sequence of DTMF tones as a WAV file.',
  category: 'audio',
  keywords: ['dtmf', 'touch tone', 'dial', 'phone', 'keypad', 'telephone', 'tones', 'wav'],
  aliases: ['touch-tone generator', 'dial tone', 'nada tombol telepon'],
  icon: 'phone',
  related: ['tone-generator', 'frequency-sweep', 'morse-code'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each key is two sine tones played together: a row tone (697, 770, 852 or 941 Hz) and a column tone (1209, 1336, 1477 or 1633 Hz). For example <code>5 = 770 + 1336 Hz</code> and <code># = 941 + 1477 Hz</code>. The A–D column is used by some radio and test equipment.</p>
<p>A sequence is <code>n</code> tones with <code>n − 1</code> gaps between them. Exchanges usually need tones and gaps of at least 40 ms. Each tone ramps in and out over 5 ms so it doesn't click.</p>
<p>The WAV is 8 kHz mono, the telephone rate, saved at the volume you set (capped at −6 dBFS). Playback goes through a limiter.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Sequence: '123' }, expect: ['dtmf-123.wav', '0:00.65'] };
