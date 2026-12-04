import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'jpg-to-png',
  name: 'JPG to PNG Converter',
  description: 'Convert JPEG images to PNG in your browser, one or many at once. Nothing is uploaded.',
  category: 'images',
  keywords: ['jpg', 'png', 'convert', 'image', 'converter', 'batch'],
  aliases: ['jpg ke png', 'jpeg to png'],
  icon: 'file-image',
  related: ['image-convert', 'batch-convert', 'image-compress'],
  engine: 'image-convert',
  props: { from: 'jpeg', to: 'png' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your JPEG image is decoded by the browser, drawn onto a canvas at its full size and saved again as PNG. Nothing is uploaded: the conversion runs in this tab, and you can drop several files and download them as a ZIP.</p>
<p>PNG is lossless, so the result keeps every decoded pixel and any transparency. It can be larger than the original when the original was a lossy JPEG or WebP.</p>
<p>Camera metadata (EXIF, GPS) is not copied, and the EXIF rotation is applied to the pixels so the image stays upright.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.jpg' }, expect: ['sample.png', '96 × 64'] };
