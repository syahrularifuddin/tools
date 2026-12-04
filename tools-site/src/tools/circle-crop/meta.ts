import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'circle-crop',
  name: 'Circle Crop Image',
  description: 'Cut a circle out of an image with a transparent outside. Zoom and move the circle, add a ring.',
  category: 'images',
  keywords: ['circle', 'round', 'crop', 'avatar', 'transparent', 'png', 'image'],
  aliases: ['crop circle', 'potong lingkaran', 'round crop'],
  icon: 'circle-dashed',
  related: ['profile-picture-maker', 'rounded-corners', 'image-crop'],
  engine: 'image-border',
  props: { mode: 'circle' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The circle starts as the largest one that fits: its diameter is the image's short side. Zoom divides that diameter (200 % is half as wide); the sliders move it between the edges. Pixels outside the circle are transparent, so the result is a PNG at the crop's own size. A ring is drawn just inside the edge.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, expect: ['64 × 64', 'sample-circle.png'] };
