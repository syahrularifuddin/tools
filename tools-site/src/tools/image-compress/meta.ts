import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-compress',
  name: 'Image Compressor',
  description: 'Make JPEG, PNG and WebP images smaller with a quality slider or a target file size, with a live preview.',
  category: 'images',
  keywords: ['compress', 'image', 'reduce', 'size', 'jpeg', 'jpg', 'png', 'webp', 'kb', 'optimize', 'quality'],
  aliases: ['kompres gambar', 'perkecil ukuran foto', 'compress jpg', 'reduce image size'],
  icon: 'image-down',
  related: ['image-optimizer', 'batch-compress', 'image-resize', 'image-convert'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is decoded and encoded again at the quality you choose. JPEG, WebP and AVIF are lossy: lower quality throws away fine detail the eye barely notices, which is where most of the bytes go. Use the Result/Original switch to compare.</p>
<p><strong>Target size</strong> finds the highest quality that fits by bisection: it encodes at 95 %, then at 5 %, then halves the range up to six more times, so it takes at most eight trial encodes. If even 5 % is too big, it says so; shrink the image with the resizer instead.</p>
<p>PNG is lossless, so quality has no effect; convert it to WebP or JPEG for a big saving. With "Keep the original if it's smaller" on, a file that would grow is handed back unchanged. Everything runs in your browser.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.jpg' }, expect: ['sample-compressed.jpg', 'Was 1.98 kB'] };
