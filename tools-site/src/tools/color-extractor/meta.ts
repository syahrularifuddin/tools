import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'color-extractor',
  name: 'Color Extractor',
  description: 'Find the dominant colours in an image with how much each covers, and copy them as HEX, RGB or HSL.',
  category: 'images',
  keywords: ['color', 'colour', 'extract', 'dominant', 'palette', 'picker', 'hex', 'k-means', 'image'],
  aliases: ['ambil warna gambar', 'warna dominan', 'colour extractor', 'color picker from image'],
  icon: 'pipette',
  related: ['image-palette', 'color-tools', 'color-blindness-simulator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is scaled to about 160 px on its long side (around 25,000 pixels, plenty for colour statistics) and transparent pixels are skipped. The remaining colours are grouped with <strong>k-means</strong>: k starting centres are chosen with k-means++ (each new centre far from the previous ones), then every pixel joins its nearest centre and each centre moves to the average of its pixels, repeated until nothing changes. Each centre is one palette colour; its share is the fraction of pixels in its group.</p>
<p>The starting points use a fixed seed, so the same image always gives the same palette. If the image has fewer distinct colours than you ask for, only those are returned.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['colours found', '--color-1: #'] };
