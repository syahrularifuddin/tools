import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'threshold-image',
  name: 'Threshold Image',
  description: 'Turn an image into pure black and white at a brightness cut-off you choose. Good for scans and stencils.',
  category: 'images',
  keywords: ['threshold', 'black and white', 'binary', '1-bit', 'stencil', 'scan', 'bitmap'],
  aliases: ['ambang batas', 'hitam putih tegas', 'binarize'],
  icon: 'square-asterisk',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'threshold' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each pixel's luminance <code>0.2126 R + 0.7152 G + 0.0722 B</code> is compared with the threshold: at or above it becomes white, below it black. Raise the threshold to keep only the darkest parts (for faint pencil lines), lower it for bold shapes.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-threshold.png', '96 × 64'] };
