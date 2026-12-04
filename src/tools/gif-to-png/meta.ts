import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'gif-to-png',
  name: 'GIF to PNG Converter',
  description: 'Convert GIF images to PNG in your browser, one or many at once. Nothing is uploaded.',
  category: 'images',
  keywords: ['gif', 'png', 'convert', 'image', 'converter', 'batch'],
  aliases: ['gif ke png'],
  icon: 'file-image',
  related: ['image-convert', 'batch-convert', 'image-compress'],
  engine: 'image-convert',
  props: { from: 'gif', to: 'png' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your GIF image is decoded by the browser, drawn onto a canvas at its full size and saved again as PNG. Nothing is uploaded: the conversion runs in this tab, and you can drop several files and download them as a ZIP.</p>
<p>PNG is lossless, so the result keeps every decoded pixel and any transparency. It can be larger than the original when the original was a lossy JPEG or WebP.</p>
<p>Camera metadata (EXIF, GPS) is not copied, and the EXIF rotation is applied to the pixels so the image stays upright.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.gif' }, expect: ['sample.png', '48 × 32'] };
