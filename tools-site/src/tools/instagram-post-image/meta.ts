import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'instagram-post-image',
  name: 'Instagram Post Image',
  description: 'Square (1080 × 1080) or portrait 4:5 quote and announcement posts for Instagram.',
  category: 'social',
  keywords: ['instagram', 'post', 'square', 'quote', 'feed'],
  aliases: ['ig post maker', 'desain postingan ig'],
  icon: 'square',
  engine: 'social-image-maker',
  props: { size: 'instagram-post' },
  related: ['social-image-maker', 'background-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is drawn on a canvas in this page at 1080 × 1080 px and saved as PNG or JPEG. Nothing is uploaded.</p>
<p>Text wraps at word boundaries inside the padding and shrinks to fit if it is too long. Fonts are your system's own, so no web fonts are fetched. Other platform sizes are in the Size menu.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Title: 'Launch day' }, expect: ['1080 × 1080 px', 'instagram-post.png'] };
