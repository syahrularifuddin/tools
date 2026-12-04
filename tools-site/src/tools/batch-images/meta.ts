import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'batch-images',
  name: 'Batch Image Processor',
  description: 'Resize, convert and compress a set of images in one pass, rename them and download a ZIP.',
  category: 'images',
  keywords: ['batch', 'bulk', 'pipeline', 'resize', 'convert', 'compress', 'rename', 'zip', 'images'],
  aliases: ['proses banyak gambar', 'bulk image editor'],
  icon: 'workflow',
  related: ['batch-resize', 'batch-compress', 'batch-convert', 'image-optimizer'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each image goes through the same pipeline: decode (with EXIF rotation applied), shrink to fit inside the maximum width and height (never enlarged; large reductions in halving steps), then encode in the chosen format and quality.</p>
<p>File names come from the pattern: <code>{name}</code> is the original name, <code>{n}</code> a number padded to the batch size (01…12), <code>{w}</code> and <code>{h}</code> the new size. Characters that file systems reject are replaced with "-". Everything runs in your browser and the ZIP is built locally.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.jpg'] }, fill: { 'Max width': '48' }, expect: ['2 of 2 ready', '48 × 32', 'sample.webp'] };
