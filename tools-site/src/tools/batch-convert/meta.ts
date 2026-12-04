import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'batch-convert',
  name: 'Batch Image Converter',
  description: 'Convert many images to PNG, JPEG, WebP or AVIF at once and download them as one ZIP.',
  category: 'images',
  keywords: ['batch', 'bulk', 'convert', 'images', 'zip', 'webp', 'jpg', 'png'],
  aliases: ['bulk image converter', 'konversi gambar banyak'],
  icon: 'images',
  related: ['image-convert', 'batch-compress', 'batch-resize', 'batch-images'],
  engine: 'image-convert',
  props: { batch: true, to: 'webp' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Drop or choose as many images as you like. Each one is decoded, drawn at full size and saved in the format you pick; change the format or quality and every file is converted again. "Download all" packs the results into one ZIP made in your browser.</p>
<p>Files are processed one at a time so big batches don't run your device out of memory. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.jpg'] }, expect: ['2 of 2 ready', 'sample.webp'] };
