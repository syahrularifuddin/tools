import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'x-post-image',
  name: 'X Post Image',
  description: '16:9 images (1600 × 900) for posts on X, formerly Twitter, that show uncropped in the feed.',
  category: 'social',
  keywords: ['x', 'twitter', 'post', 'tweet', '16:9'],
  aliases: ['tweet image', 'twitter post image'],
  icon: 'message-square',
  engine: 'social-image-maker',
  props: { size: 'x-post' },
  related: ['social-image-maker', 'background-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is drawn on a canvas in this page at 1600 × 900 px and saved as PNG or JPEG. Nothing is uploaded.</p>
<p>Text wraps at word boundaries inside the padding and shrinks to fit if it is too long. Fonts are your system's own, so no web fonts are fetched. Other platform sizes are in the Size menu.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Title: 'Launch day' }, expect: ['1600 × 900 px', 'x-post.png'] };
