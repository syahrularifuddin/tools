import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-joiner',
  name: 'Audio Joiner',
  description: 'Join several audio clips into one WAV, in any order, with silence or a crossfade between them.',
  category: 'audio',
  keywords: ['join', 'merge', 'combine', 'concatenate', 'audio', 'mp3', 'wav', 'crossfade', 'gap'],
  aliases: ['gabung audio', 'audio merger', 'combine audio', 'merge mp3'],
  icon: 'combine',
  related: ['audio-trimmer', 'audio-fade', 'audio-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each clip is decoded in your browser. Clips with different sample rates are resampled to the highest one (windowed-sinc), and mono clips are copied to both sides when another clip is stereo. Then they are placed end to end.</p>
<ul><li><strong>Silence</strong> inserts a pause of the length you choose.</li><li><strong>Crossfade</strong> overlaps neighbouring clips: the first fades out with <code>cos(x · π/2)</code> while the next fades in with <code>sin(x · π/2)</code>, so the overall power stays even. The overlap is never longer than the shorter clip.</li></ul>
<p>The result is a WAV file made in memory; nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio files': ['sample.wav', 'sample.wav'] }, expect: ['joined-audio.wav', '0:02.00'] };
