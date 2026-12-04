import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'webp-to-jpg',
  name: 'WebP to JPG Converter',
  description: 'Convert WebP images to JPEG in your browser, one or many at once. Nothing is uploaded.',
  category: 'images',
  keywords: ['webp', 'jpg', 'convert', 'image', 'converter', 'batch'],
  aliases: ['webp ke jpg', 'webp to jpeg'],
  icon: 'file-image',
  related: ['image-convert', 'batch-convert', 'image-compress'],
  engine: 'image-convert',
  props: { from: 'webp', to: 'jpeg' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your WebP image is decoded by the browser, drawn onto a canvas at its full size and saved again as JPEG. Nothing is uploaded: the conversion runs in this tab, and you can drop several files and download them as a ZIP.</p>
<p>JPEG has no transparency, so see-through pixels are filled with the background colour (white by default). Quality 80–90 % keeps photos looking the same at a fraction of the size.</p>
<p>Camera metadata (EXIF, GPS) is not copied, and the EXIF rotation is applied to the pixels so the image stays upright.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.webp' }, expect: ['sample.jpg', '96 × 64'] };
