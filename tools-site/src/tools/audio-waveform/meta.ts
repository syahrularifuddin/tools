import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-waveform',
  name: 'Audio Waveform Image',
  description: 'Draw the waveform of an audio file as bars or a filled shape, in your colours, and save it as SVG or PNG.',
  category: 'audio',
  keywords: ['waveform', 'audio', 'image', 'svg', 'png', 'podcast', 'visualizer', 'sound wave', 'soundwave'],
  aliases: ['waveform generator', 'sound wave image', 'gambar gelombang suara'],
  icon: 'audio-lines',
  related: ['audio-inspector', 'audio-spectrogram', 'audio-editor'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The audio is decoded in your browser and split into as many columns as the image needs (one per bar, or one per pixel for the filled and outline styles). Each column keeps the lowest and highest sample of every channel inside it, so short clicks and peaks stay visible however long the file is.</p>
<p>Bars use the larger of the two and are centred; the filled and outline styles trace the highest values along the top and the lowest along the bottom. "Fill the height" scales everything so the loudest peak touches the edges; switch it off to keep the true level (full scale = full height).</p>
<p>The SVG is drawn first; the PNG is that SVG rendered onto a canvas at the chosen size.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'Audio file': 'sample.wav' },
  expect: ['sample-waveform.svg', '1,200 × 240 px'],
};
