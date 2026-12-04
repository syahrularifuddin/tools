import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'screenshot-stitch-horizontal',
  name: 'Stitch Screenshots Side by Side',
  description: 'Put screenshots next to each other in one image, matched to the same height. Good for before and after.',
  category: 'images',
  keywords: ['stitch', 'screenshots', 'horizontal', 'side by side', 'before after', 'join', 'combine'],
  aliases: ['side by side images', 'gabung screenshot samping', 'before and after'],
  icon: 'columns-3',
  related: ['screenshot-stitch-vertical', 'image-combine', 'screenshot-studio'],
  engine: 'image-combine',
  props: { mode: 'horizontal' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each screenshot is scaled to the height of the first one, keeping its proportions, and placed to the right of the previous one, with an optional gap and padding. Switch off matching to keep the original sizes and align them to the top, middle or bottom. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.jpg'] }, expect: ['192 × 64', 'stitched.png'] };
