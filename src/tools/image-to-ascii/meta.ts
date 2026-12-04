import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-to-ascii',
  name: 'Image to ASCII Art',
  description: 'Redraw a picture with text characters: plain ASCII to paste anywhere, or coloured HTML.',
  category: 'images',
  keywords: ['ascii', 'ascii art', 'text art', 'image to text', 'characters', 'terminal'],
  aliases: ['gambar jadi teks', 'seni ascii', 'ascii art generator'],
  icon: 'type',
  related: ['image-effects', 'halftone-generator', 'pixel-art-maker'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is scaled to the chosen width in characters and to about half as many rows per column, because a character cell is roughly twice as tall as it is wide. Each scaled pixel's luminance <code>0.2126 R + 0.7152 G + 0.0722 B</code> picks a character from the set: light pixels get sparse characters such as a space or a dot, dark pixels dense ones such as <code>@</code>. "Light on dark" reverses that for dark backgrounds. Transparent areas count as background.</p>
<p>With Colour on, each character keeps its pixel's colour; the HTML file wraps neighbouring characters of the same colour in one span and escapes every character, so a custom set containing <code>&lt;</code> or <code>&amp;</code> can't turn into markup.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: '80 × 27 characters' };
