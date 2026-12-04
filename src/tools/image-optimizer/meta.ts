import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-optimizer',
  name: 'Image Optimizer',
  description: 'One step to smaller images: drop photos or screenshots and get WebP files ready for the web.',
  category: 'images',
  keywords: ['optimize', 'optimizer', 'webp', 'web', 'images', 'smaller', 'page speed', 'compress'],
  aliases: ['optimasi gambar', 'optimize images for web'],
  icon: 'gauge',
  related: ['image-compress', 'batch-images', 'png-to-webp', 'jpg-to-webp'],
  engine: 'image-compress',
  props: { preset: 'optimize' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each image is re-encoded as WebP at 80 % quality, a setting that is very hard to tell apart from the original for photos and screenshots and is typically 25–80 % smaller than JPEG or PNG. Transparency is kept.</p>
<p>WebP shows in every current browser. Camera metadata is dropped and the EXIF rotation is applied. Files are processed in this tab; download them one by one or as a ZIP.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, expect: ['sample-compressed.webp', 'Was 6.50 kB'] };
