import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'rounded-corners',
  name: 'Round Image Corners',
  description: 'Round the corners of images with transparent or coloured corners. Works on a batch at once.',
  category: 'images',
  keywords: ['rounded', 'corners', 'radius', 'round', 'image', 'png', 'transparent'],
  aliases: ['rounded corners', 'sudut bulat', 'round corners'],
  icon: 'square-round-corner',
  related: ['image-border', 'circle-crop', 'screenshot-studio'],
  engine: 'image-border',
  props: { mode: 'rounded' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is clipped to a rounded rectangle whose radius is a percentage of the short side: at 50 % the short side becomes a full semicircle. Outside the curve the pixels are transparent (saved as PNG) or filled with a colour you choose, in which case the file keeps its format.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.jpg' }, expect: ['96 × 64', 'sample-rounded.png'] };
