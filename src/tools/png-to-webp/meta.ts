import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'png-to-webp',
  name: 'PNG to WebP Converter',
  description: 'Convert PNG images to WebP in your browser, one or many at once. Nothing is uploaded.',
  category: 'images',
  keywords: ['png', 'webp', 'convert', 'image', 'converter', 'batch'],
  aliases: ['png ke webp'],
  icon: 'file-image',
  related: ['image-convert', 'batch-convert', 'image-compress'],
  engine: 'image-convert',
  props: { from: 'png', to: 'webp' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your PNG image is decoded by the browser, drawn onto a canvas at its full size and saved again as WebP. Nothing is uploaded: the conversion runs in this tab, and you can drop several files and download them as a ZIP.</p>
<p>WebP keeps transparency and is usually 25–35 % smaller than JPEG at the same visual quality. Every current browser can show it.</p>
<p>Camera metadata (EXIF, GPS) is not copied, and the EXIF rotation is applied to the pixels so the image stays upright.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, expect: ['sample.webp', '96 × 64'] };
