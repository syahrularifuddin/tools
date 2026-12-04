import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-crop',
  name: 'Image Cropper',
  description: 'Crop an image by dragging handles, picking a ratio like 1:1 or 16:9, or typing exact pixels.',
  category: 'images',
  keywords: ['crop', 'image', 'cut', 'trim', 'ratio', 'square', '16:9', 'instagram'],
  aliases: ['potong gambar', 'crop foto', 'image cropper'],
  icon: 'crop',
  related: ['image-resize', 'batch-crop', 'image-rotate', 'image-transform'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Drag inside the box to move it, or a handle to resize it. With a ratio chosen, the opposite corner (or the centre line, for side handles) stays put and the box shrinks rather than leave the image. Arrow keys move the box by 1 px, with Shift by 10 px; the number fields set exact pixels.</p>
<p>The crop is cut from the full-resolution image, not the preview, and saved in the original format (GIF and BMP as PNG; JPEG and WebP at 92 % quality). Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, fill: { Width: '50' }, expect: ['50 × 64', 'sample-cropped.png'] };
