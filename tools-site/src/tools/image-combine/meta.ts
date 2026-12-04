import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-combine',
  name: 'Combine Images',
  description: 'Join several images into one: top to bottom, side by side or in a grid, with gaps, padding and a background.',
  category: 'images',
  keywords: ['combine', 'merge', 'join', 'stitch', 'collage', 'grid', 'images', 'side by side'],
  aliases: ['gabung gambar', 'merge images', 'image joiner', 'photo grid'],
  icon: 'layout-grid',
  related: ['screenshot-stitch-vertical', 'screenshot-stitch-horizontal', 'contact-sheet', 'image-split'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Top to bottom, every image is scaled to the first image's width (or kept at its own size and aligned); side by side, to the first image's height. The canvas is the sum of the images plus the gaps and padding: <code>height = Σ hᵢ + gap × (n − 1) + 2 × padding</code>.</p>
<p>In a grid each cell has the first image's size; other images are fitted whole inside the cell, or scaled to fill it and cropped from the centre. Results larger than the browser can draw (about 32,000 px a side or 50 megapixels) are scaled down to fit, and the page says so. Everything happens in this tab.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.jpg'] }, expect: ['96 × 128', 'combined.png'] };
