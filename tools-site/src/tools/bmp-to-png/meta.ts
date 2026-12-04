import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'bmp-to-png',
  name: 'BMP to PNG Converter',
  description: 'Convert BMP images to PNG in your browser, one or many at once. Nothing is uploaded.',
  category: 'images',
  keywords: ['bmp', 'png', 'convert', 'image', 'converter', 'batch'],
  aliases: ['bmp ke png', 'bitmap to png'],
  icon: 'file-image',
  related: ['image-convert', 'batch-convert', 'image-compress'],
  engine: 'image-convert',
  props: { from: 'bmp', to: 'png' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your BMP image is decoded by the browser, drawn onto a canvas at its full size and saved again as PNG. Nothing is uploaded: the conversion runs in this tab, and you can drop several files and download them as a ZIP.</p>
<p>PNG is lossless, so the result keeps every decoded pixel and any transparency. It can be larger than the original when the original was a lossy JPEG or WebP.</p>
<p>Camera metadata (EXIF, GPS) is not copied, and the EXIF rotation is applied to the pixels so the image stays upright.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.bmp' }, expect: ['sample.png', '4 × 2'] };
