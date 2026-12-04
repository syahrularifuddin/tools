import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'jpg-to-webp',
  name: 'JPG to WebP Converter',
  description: 'Convert JPEG images to WebP in your browser, one or many at once. Nothing is uploaded.',
  category: 'images',
  keywords: ['jpg', 'webp', 'convert', 'image', 'converter', 'batch'],
  aliases: ['jpg ke webp', 'jpeg to webp'],
  icon: 'file-image',
  related: ['image-convert', 'batch-convert', 'image-compress'],
  engine: 'image-convert',
  props: { from: 'jpeg', to: 'webp' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your JPEG image is decoded by the browser, drawn onto a canvas at its full size and saved again as WebP. Nothing is uploaded: the conversion runs in this tab, and you can drop several files and download them as a ZIP.</p>
<p>WebP keeps transparency and is usually 25–35 % smaller than JPEG at the same visual quality. Every current browser can show it.</p>
<p>Camera metadata (EXIF, GPS) is not copied, and the EXIF rotation is applied to the pixels so the image stays upright.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.jpg' }, expect: ['sample.webp', '96 × 64'] };
