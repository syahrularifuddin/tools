import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'batch-compress',
  name: 'Batch Image Compressor',
  description: 'Compress many images at once with the same quality or target size, then download a ZIP.',
  category: 'images',
  keywords: ['batch', 'bulk', 'compress', 'images', 'zip', 'reduce', 'size'],
  aliases: ['kompres banyak gambar', 'bulk image compressor'],
  icon: 'images',
  related: ['image-compress', 'batch-resize', 'batch-images'],
  engine: 'image-compress',
  props: { batch: true },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every file is re-encoded with the same settings: a fixed quality, or a target size searched per file (the highest quality that fits, found by bisection in at most eight trial encodes). Files are handled one at a time so large batches don't exhaust memory.</p>
<p>The list shows each file's size before and after; "Download all" builds a ZIP in your browser. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.jpg'] }, expect: ['2 of 2 ready', 'sample-compressed.jpg'] };
