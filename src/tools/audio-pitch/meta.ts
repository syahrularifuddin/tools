import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-pitch',
  name: 'Audio Pitch Shifter',
  description: 'Raise or lower the pitch of audio by semitones and cents while keeping its length, then save it as WAV.',
  category: 'audio',
  keywords: ['pitch', 'shift', 'semitone', 'key', 'transpose', 'audio', 'wav', 'mp3', 'karaoke'],
  aliases: ['pitch changer', 'transpose audio', 'ubah nada lagu', 'ganti kunci lagu'],
  icon: 'music',
  related: ['audio-tempo', 'audio-speed', 'tone-generator'],
  engine: 'audio-tempo',
  props: { mode: 'pitch' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A shift of <code>s</code> semitones and <code>c</code> cents multiplies every frequency by <code>f = 2^(s / 12 + c / 1200)</code>: +12 semitones doubles it (one octave), +7 is a fifth.</p>
<p>The audio is first time-stretched to <code>f</code> times its length without changing pitch (WSOLA: overlapping 40 ms slices lined up by waveform similarity), then resampled back to the original length with a windowed-sinc filter, which scales the pitch by <code>f</code>. Everything runs in a background thread in your browser; nothing is uploaded.</p>
<p>Voices pushed far up or down sound unnatural ("chipmunk" or "giant"), because the formants move with the pitch.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, expect: ['sample-pitch.wav', 'WAV, 16-bit PCM'] };
