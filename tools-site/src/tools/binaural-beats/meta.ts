import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'binaural-beats',
  name: 'Binaural Beats Generator',
  description: 'Play two slightly different tones, one per ear, and save the beat as a stereo WAV.',
  category: 'audio',
  keywords: ['binaural', 'beats', 'headphones', 'focus', 'relax', 'alpha', 'theta', 'stereo', 'tone'],
  aliases: ['binaural beat', 'brainwave tones', 'gelombang otak'],
  icon: 'headphones',
  related: ['noise-generator', 'tone-generator', 'frequency-sweep'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The left ear gets <code>carrier − beat/2</code> and the right ear <code>carrier + beat/2</code>. Neither ear hears a beat on its own; the brain notices the difference, which is heard as a slow pulsing at the beat frequency. It only works with headphones.</p>
<p>The band names (delta below 4 Hz, theta 4–8, alpha 8–13, beta 13–30, gamma above 30) are the usual EEG labels for those rates. Evidence that binaural beats change mood or focus is mixed; this tool is informational, not medical advice.</p>
<p>Playback starts quietly and the gain never goes above 0.5, followed by a limiter. The WAV (44.1 kHz stereo, up to 10 minutes) is saved at the volume you set, with 50 ms fades at both ends.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Carrier frequency': '300', 'Beat frequency': '6' },
  expect: ['297 Hz', '303 Hz', 'Theta'],
};
