import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'meme-generator',
  name: 'Meme Generator',
  description: 'Put classic top and bottom meme text on any picture: bold white letters with a black outline.',
  category: 'images',
  keywords: ['meme', 'caption', 'impact', 'funny', 'top text', 'bottom text', 'image'],
  aliases: ['meme maker', 'bikin meme', 'pembuat meme'],
  icon: 'laugh',
  related: ['add-text-to-image', 'add-caption', 'gif-maker'],
  engine: 'add-text-to-image',
  props: { mode: 'meme' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each line starts at the chosen size (a share of the image width) and shrinks step by step until it fits in at most three lines and about a quarter of the picture's height. Letters are white with a black outline so they read on any background.</p>
<p>The font is a condensed bold one from your system (Impact where installed); nothing is downloaded. Use your own pictures or ones you may share.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, fill: { 'Top text': 'Build passed' }, expect: ['96 × 64', 'sample-meme.png'] };
