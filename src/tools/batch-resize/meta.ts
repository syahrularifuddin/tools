import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'batch-resize',
  name: 'Batch Image Resizer',
  description: 'Resize many images to the same size or percentage at once and download them as a ZIP.',
  category: 'images',
  keywords: ['batch', 'bulk', 'resize', 'images', 'zip', 'scale'],
  aliases: ['resize banyak foto', 'bulk image resizer'],
  icon: 'images',
  related: ['image-resize', 'batch-compress', 'batch-images'],
  engine: 'image-resize',
  props: { batch: true },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every image gets the same rule (fit inside, fill and crop, exact size or percent), computed from its own width and height, so portrait and landscape photos both come out right. Large reductions use stepped halving for sharp results.</p>
<p>Files are processed one at a time in your browser and can be downloaded as a ZIP.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.webp'] }, fill: { Width: '48' }, expect: ['2 of 2 ready', '48 × 32'] };
