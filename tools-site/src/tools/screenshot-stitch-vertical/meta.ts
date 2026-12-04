import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'screenshot-stitch-vertical',
  name: 'Stitch Screenshots Vertically',
  description: 'Join screenshots top to bottom into one long image, matched to the same width. PNG or JPEG.',
  category: 'images',
  keywords: ['stitch', 'screenshots', 'vertical', 'long screenshot', 'scroll', 'join', 'combine', 'chat'],
  aliases: ['long screenshot', 'gabung screenshot', 'screenshot stitcher'],
  icon: 'rows-3',
  related: ['screenshot-stitch-horizontal', 'image-combine', 'screenshot-studio'],
  engine: 'image-combine',
  props: { mode: 'vertical' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each screenshot is scaled to the width of the first one, keeping its proportions, and placed under the previous one. Add a gap to separate them or leave it at 0 for one seamless strip. Very long results are scaled down to stay within what a browser canvas can hold (about 32,000 px tall). Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.webp'] }, expect: ['96 × 128', 'stitched.png'] };
