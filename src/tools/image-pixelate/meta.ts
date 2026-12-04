import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-pixelate',
  name: 'Pixelate Image',
  description: 'Pixelate a whole image or just the parts you select, like faces and number plates.',
  category: 'images',
  keywords: ['pixelate', 'mosaic', 'censor', 'blur face', 'hide', 'privacy', 'blocks'],
  aliases: ['pikselasi gambar', 'mosaik foto', 'pixelate face'],
  icon: 'grid-3x3',
  related: ['image-redact', 'pixel-art-maker'],
  engine: 'image-redact',
  props: { mode: 'pixelate', whole: true },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The area is split into a grid of cells (at least 8 × 8 px each) and every cell becomes the average colour of the pixels inside it. With "Whole image" on, the grid covers everything; switch it off to draw boxes over only the parts to hide.</p>
<p>The result is encoded again, so the saved file has only the averaged cells in those areas and no photo metadata. For text, a solid box is safer than pixelation. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['Whole image', 'sample-pixelated.png'] };
