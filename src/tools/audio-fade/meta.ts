import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'audio-fade',
  name: 'Audio Fade In and Out',
  description: 'Add a fade-in and fade-out to an audio file with a linear, equal-power or exponential curve.',
  category: 'audio',
  keywords: ['fade', 'fade in', 'fade out', 'audio', 'curve', 'crossfade'],
  aliases: ['efek fade', 'fade audio'],
  icon: 'audio-lines',
  related: ['audio-editor', 'audio-converter', 'audio-inspector'],
  engine: 'audio-editor',
  props: { op: 'fade' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The first seconds are multiplied by a curve rising from 0 to 1, the last ones by the same curve falling. Equal power follows <code>sin(x · π/2)</code> and sounds smooth; linear is <code>x</code>; exponential (<code>x³</code>) starts slowly, which suits music endings.</p>
<p>Everything happens in this tab: the file is decoded in memory and never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Audio file': 'sample.wav' }, fill: { 'Fade in': '0.3' }, expect: ['sample-faded.wav', '0:01.00'] };
